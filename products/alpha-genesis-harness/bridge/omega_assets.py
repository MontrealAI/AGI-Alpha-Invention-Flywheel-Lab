# SPDX-License-Identifier: Apache-2.0
"""Private paired Ω Asset queries and unsigned wallet delivery."""

import json
from pathlib import Path
import re
from subprocess import DEVNULL, TimeoutExpired, run
from tempfile import TemporaryDirectory, TemporaryFile

from .adapters import BridgeError


NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}\Z")
QUOTE = re.compile(r"[0-9a-f]{96}:[0-9a-f]{96}\Z")
CURSOR = re.compile(r"0|[1-9][0-9]{0,18}\Z")
CONTRACT = re.compile(r"[1-9][0-9]{0,18}\Z")
LIMIT = 64 * 1024


class OmegaAssets:
    portfolio = True

    def __init__(self, config):
        fields = {"executable", "history", "pins", "catalogue", "artifacts", "inbox", "account", "contracts"}
        if type(config) is not dict or set(config) != fields or not NAME.fullmatch(str(config.get("account", ""))):
            raise ValueError("supply an explicit local Ω Asset authority configuration")
        for field in fields - {"account", "contracts"}:
            if type(config[field]) is not str or not Path(config[field]).is_absolute():
                raise ValueError("Ω Asset paths must be absolute and operator-owned")
        if (type(config["contracts"]) is not list or not 1 <= len(config["contracts"]) <= 128
                or any(type(item) is not str or not CONTRACT.fullmatch(item) for item in config["contracts"])):
            raise ValueError("enroll the exact allowed native contracts")
        self.config = {**config, "contracts": frozenset(config["contracts"])}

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
            if set(body) == {"after"} and type(after) is str and CURSOR.fullmatch(after):
                return "portfolio", {"account": actor, "after": int(after), "catalogue": self._catalogue(),
                                     "contracts": sorted(map(int, contracts))}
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
            return "discover", {"catalogue": self._catalogue(), "goal": body["capability"], "account": actor}
        if (operation == "omega-meter-operate" and set(body) == {"job"}
                and type(body["job"]) is str and NAME.fullmatch(body["job"])):
            return "prepare-usage", {"actor": actor, "action": "operate", "job": body["job"], "capability": 1,
                                     "contracts": sorted(map(int, contracts))}
        if (operation == "omega-operate" and set(body) == {"contract"}
                and type(body["contract"]) is str and body["contract"] in contracts):
            return "prepare", {"actor": actor, "action": "operate", "contract": int(body["contract"]),
                               "parameters": {"capability": 1}}
        raise BridgeError("OMEGA_SCOPE", "This productive action is outside the local consent.", 403)

    def call(self, operation, body, *, remaining):
        config = self.config
        action, data = self._request(operation, body)
        with TemporaryDirectory(prefix="frontier-omega-") as scratch, TemporaryFile() as output:
            request = Path(scratch) / "request.json"
            request.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
            command = [config["executable"], action, "--history", config["history"],
                       "--pins", config["pins"], "--input", str(request)]
            if action in ("discover", "portfolio"):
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
        value = json.loads(document)
        if action == "portfolio":
            return value
        if action != "discover":
            return {"inbox": value["inbox"]}
        # Filter the usable actions to the same explicitly enrolled wallet boundary.
        for record in value["operating_dependencies"]:
            record["contract"] = str(record["contract"])
            record["wallet_action"] = record["contract"] in config["contracts"]
        for job in value.get("service_jobs", ()):
            job["wallet_action"] = job["operation_ready"] is True and job["contract"] in config["contracts"]
        value["height"] = str(value["height"])
        return value
