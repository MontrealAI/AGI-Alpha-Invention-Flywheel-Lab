# SPDX-License-Identifier: Apache-2.0
"""Private paired Ω Asset queries and unsigned wallet delivery."""

import json
from base64 import b64encode
from pathlib import Path
import re
from subprocess import DEVNULL, TimeoutExpired, run
from tempfile import TemporaryDirectory, TemporaryFile

from .adapters import BridgeError
from .member_lease import MemberLease


NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}\Z")
QUOTE = re.compile(r"[0-9a-f]{96}:[0-9a-f]{96}\Z")
CURSOR = re.compile(r"0|[1-9][0-9]{0,18}\Z")
CONTRACT = re.compile(r"[1-9][0-9]{0,18}\Z")
LIMIT = 64 * 1024
MANAGEMENT = {"submit", "review", "dispute", "accept", "settle", "cancel", "refund"}


class OmegaAssets:
    portfolio = True
    enterprise = True
    scoped_actions = True

    def __init__(self, config):
        fields = {"executable", "history", "pins", "catalogue", "artifacts", "inbox", "account", "contracts"}
        if (type(config) is not dict or not fields <= set(config) <= fields | {"agent", "member"}
                or not NAME.fullmatch(str(config.get("account", "")))):
            raise ValueError("supply an explicit local Ω Asset authority configuration")
        for field in fields - {"account", "contracts"}:
            if type(config[field]) is not str or not Path(config[field]).is_absolute():
                raise ValueError("Ω Asset paths must be absolute and operator-owned")
        if (type(config["contracts"]) is not list or not 1 <= len(config["contracts"]) <= 128
                or any(type(item) is not str or not CONTRACT.fullmatch(item) for item in config["contracts"])):
            raise ValueError("enroll the exact allowed native contracts")
        self.config = {**config, "contracts": frozenset(config["contracts"])}
        self.member = MemberLease(config["member"], config["account"], config["pins"]) if "member" in config else None

        self.agent = config.get("agent")
        if self.agent is not None:
            required = {"executable", "store", "missions"}
            if (type(self.agent) is not dict or not required <= set(self.agent)
                    or set(self.agent) - required - {"workbench", "suppliers", "planning-catalogue", "planner"}
                    or type(self.agent["missions"]) is not list or len(self.agent["missions"]) > 32
                    or any(type(item) is not str or not QUOTE.fullmatch(item) for item in self.agent["missions"])
                    or any(type(value) is not str or not Path(value).is_absolute()
                           for key, value in self.agent.items() if key != "missions")):
                raise ValueError("invalid operator-enrolled private mission journal")
            if "planner" in self.agent and "planning-catalogue" not in self.agent:
                raise ValueError("planner needs enrolled action choices")
        self.planning = self.agent is not None and "planning-catalogue" in self.agent

    def check_member(self):
        if self.member is not None:
            self.member.check()
        else:
            genesis = Path(self.config["history"]) / "genesis.json"
            if genesis.is_file():
                with genesis.open("rb") as stream:
                    network = json.load(stream)
                if "financial_authority" in network:
                    raise BridgeError("OMEGA_MEMBER_ACCESS", "Financial work needs an enrolled protected session.", 403)

    def _catalogue(self):
        with Path(self.config["catalogue"]).open("rb") as stream:
            raw = stream.read(LIMIT + 1)
        if not 1 <= len(raw) <= LIMIT:
            raise ValueError("the operator-enrolled catalogue exceeds the local bound")
        return json.loads(raw)

    def _request(self, operation, body):
        actor = self.config["account"]
        contracts = self.config["contracts"]
        if type(body) is not dict:
            raise BridgeError("OMEGA_SCOPE", "This productive action is outside the local consent.", 403)
        if operation == "omega-portfolio":
            after = body.get("after")
            if set(body) == {"after"} and after == "0":
                return "portfolio", {"account": actor, "after": int(after), "catalogue": self._catalogue(),
                                     "contracts": sorted(map(int, contracts))}
        if operation == "omega-portfolio-page":
            if (set(body) == {"after", "service_after", "root", "catalogue"}
                    and all(type(body[key]) is str for key in body)
                    and CURSOR.fullmatch(body["after"]) and (not body["service_after"] or NAME.fullmatch(body["service_after"]))
                    and QUOTE.fullmatch(body["root"]) and QUOTE.fullmatch(body["catalogue"])):
                return "portfolio", {"account": actor, "after": int(body["after"]), "service_after": body["service_after"],
                                     "expected_root": body["root"], "expected_catalogue": body["catalogue"],
                                     "catalogue": self._catalogue(), "contracts": sorted(map(int, contracts))}
        if operation == "omega-manage":
            fields = {"job", "action", "root"}
            if (fields <= set(body) <= fields | {"decision"} and all(type(body[key]) is str for key in fields)
                    and NAME.fullmatch(body["job"]) and body["action"] in MANAGEMENT and QUOTE.fullmatch(body["root"])):
                action, decision = body["action"], body.get("decision")
                valid = "decision" not in body
                if action == "review":
                    valid = (type(decision) is dict and set(decision) == {"verdict", "approve"}
                             and type(decision["verdict"]) is str and QUOTE.fullmatch(decision["verdict"])
                             and type(decision["approve"]) is bool)
                elif action == "dispute":
                    valid = (type(decision) is dict and set(decision) == {"challenge"}
                             and type(decision["challenge"]) is str and QUOTE.fullmatch(decision["challenge"]))
                if valid:
                    return "prepare-management", {**body, "account": actor, "contracts": sorted(map(int, contracts))}
        if operation in ("omega-proof", "omega-acquire"):
            contract, quote = body.get("contract"), body.get("quote")
            expected = {"contract", "quote"} if operation == "omega-acquire" else {"contract"}
            if (set(body) == expected and type(contract) is str and contract in contracts
                    and (operation == "omega-proof" or type(quote) is str and QUOTE.fullmatch(quote))):
                data = {"account": actor, "contract": int(contract), "catalogue": self._catalogue()}
                if operation == "omega-acquire":
                    return "prepare-purchase", {**data, "quote": quote}
                return "portfolio-proof", data
        if (operation == "omega-discover" and set(body) == {"capability"}
                and type(body["capability"]) is str and NAME.fullmatch(body["capability"])):
            return "discover", {"catalogue": self._catalogue(), "goal": body["capability"], "account": actor,
                                "contracts": sorted(map(int, contracts))}
        root = body.get("root")
        anchor = {} if "root" not in body else {"root": root}
        if anchor and (type(root) is not str or not QUOTE.fullmatch(root)):
            raise BridgeError("OMEGA_SCOPE", "This action requires an exact certified root.", 403)
        if (operation == "omega-meter-operate" and set(body) == {"job", *anchor}
                and type(body["job"]) is str and NAME.fullmatch(body["job"])):
            return "prepare-usage", {"actor": actor, "action": "operate", "job": body["job"], "capability": 1,
                                     "contracts": sorted(map(int, contracts)), **anchor}
        if (operation == "omega-operate" and set(body) == {"contract", *anchor}
                and type(body["contract"]) is str and body["contract"] in contracts):
            return "prepare", {"actor": actor, "action": "operate", "contract": int(body["contract"]),
                               "parameters": {"capability": 1}, **anchor}
        raise BridgeError("OMEGA_SCOPE", "This productive action is outside the local consent.", 403)

    def call(self, operation, body, *, remaining):
        self.check_member()
        config = self.config
        if operation == "omega-mission-draft":
            objective = body.get("objective") if type(body) is dict and set(body) == {"objective"} else None
            if not self.planning or type(objective) is not str or not 1 <= len(objective.encode("utf-8")) <= 2048:
                raise BridgeError("OMEGA_SCOPE", "This draft is outside the local consent.", 403)
            encoding = b64encode(objective.encode("utf-8")).decode("ascii")
            return self._execute(self.agent["executable"], "draft", {"objective_base64": encoding}, remaining, agent=True)
        if operation == "omega-mission-list":
            if not self.planning or body != {}:
                raise BridgeError("OMEGA_SCOPE", "This listing is outside the local consent.", 403)
            result = self._execute(self.agent["executable"], "missions", {}, remaining, agent=True)
            return {"missions": list(dict.fromkeys(self.agent["missions"] + result["missions"]))}
        if operation in ("omega-mission-status", "omega-mission-advance"):
            mission = body.get("mission") if type(body) is dict and set(body) == {"mission"} else None
            if self.agent is None or type(mission) is not str or not QUOTE.fullmatch(mission):
                raise BridgeError("OMEGA_SCOPE", "This mission is outside the local consent.", 403)
            planned = mission not in self.agent["missions"]
            if planned and not self.planning:
                raise BridgeError("OMEGA_SCOPE", "This mission is outside the local consent.", 403)
            action = "advance" if operation == "omega-mission-advance" else "status"
            result = self._execute(self.agent["executable"], action, {"mission": mission}, remaining,
                                   agent=True, planned=planned)
            if action == "status":
                return result
            return {key: result[key] for key in ("status", "step", "inbox") if key in result}
        action, data = self._request(operation, body)
        value = self._execute(config["executable"], action, data, remaining)
        if action in ("portfolio", "portfolio-proof"):
            return value
        if action != "discover":
            return {"inbox": value["inbox"]}
        for record in value["operating_dependencies"]:
            record["contract"] = str(record["contract"])
            record["wallet_action"] = record["contract"] in config["contracts"]
        for job in value.get("service_jobs", ()):
            job["wallet_action"] = job["operation_ready"] is True and job["contract"] in config["contracts"]
        value["height"] = str(value["height"])
        return value

    def _execute(self, executable, action, data, remaining, *, agent=False, planned=False):
        config = self.config
        with TemporaryDirectory(prefix="frontier-omega-") as scratch, TemporaryFile() as output:
            request = Path(scratch) / "request.json"
            request.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
            command = [executable, action, "--history", config["history"],
                       "--pins", config["pins"], "--input", str(request)]
            if agent:
                command.extend(["--owner", config["account"], "--store", self.agent["store"]])
                if planned:
                    command.append("--planned")
                if action == "draft":
                    for option in ("planning-catalogue", "planner"):
                        if option in self.agent:
                            command.extend(["--" + option, self.agent[option]])
                if action == "advance":
                    command.extend(["--inbox", config["inbox"]])
                    for option in ("workbench", "suppliers"):
                        if option in self.agent:
                            command.extend(["--" + option, self.agent[option]])
            elif action in ("discover", "portfolio"):
                command.extend(["--artifacts", config["artifacts"]])
            elif action != "portfolio-proof":
                command.extend(["--inbox", config["inbox"]])
            try:
                result = run(command, cwd=scratch, stdin=DEVNULL, stdout=output, stderr=DEVNULL,
                             env={"LANG": "C", "PATH": "/usr/bin:/bin"}, timeout=min(30, remaining()), check=False)
            except (OSError, TimeoutExpired) as error:
                raise BridgeError("OMEGA_UNAVAILABLE", "The local native verifier is unavailable.", 503) from error
            output.seek(0)
            document = output.read(LIMIT + 1)
        if result.returncode or len(document) > LIMIT:
            raise BridgeError("OMEGA_UNAVAILABLE", "The local native verifier declined this request.", 409)
        if action == "portfolio-proof":
            return {"document": document.decode("ascii").rstrip()}
        return json.loads(document)
