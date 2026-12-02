# SPDX-License-Identifier: Apache-2.0
"""Private paired Ω Asset queries and unsigned wallet delivery."""

import json
from pathlib import Path
import re
from subprocess import DEVNULL, TimeoutExpired, run
from tempfile import TemporaryDirectory, TemporaryFile

from .adapters import BridgeError


NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}\Z")
CONTRACT = re.compile(r"[1-9][0-9]{0,18}\Z")
LIMIT = 64 * 1024


class OmegaAssets:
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

    def call(self, operation, body, *, remaining):
        config = self.config
        discovery = operation == "omega-discover"
        metered = operation == "omega-meter-operate"
        selector = "capability" if discovery else "job" if metered else "contract"
        key = body.get(selector) if type(body) is dict and set(body) == {selector} else None
        permitted = type(key) is str and (NAME.fullmatch(key) if discovery or metered else key in config["contracts"])
        if not permitted:
            raise BridgeError("OMEGA_SCOPE", "This productive action is outside the local consent.", 403)
        actor = config["account"]
        if discovery:
            with Path(config["catalogue"]).open("rb") as stream:
                raw = stream.read(LIMIT + 1)
            if not 1 <= len(raw) <= LIMIT:
                raise ValueError("the operator-enrolled catalogue exceeds the local bound")
            catalogue = json.loads(raw)
            data = {"catalogue": catalogue, "goal": key, "account": actor}
        elif metered:
            data = {"actor": actor, "action": "operate", "job": key, "capability": 1,
                    "contracts": sorted(int(contract) for contract in config["contracts"])}
        else:
            data = {"actor": actor, "action": "operate", "contract": int(key), "parameters": {"capability": 1}}
        with TemporaryDirectory(prefix="frontier-omega-") as scratch, TemporaryFile() as output:
            request = Path(scratch) / "request.json"
            request.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
            command = [config["executable"], "discover" if discovery else "prepare-usage" if metered else "prepare", "--history", config["history"],
                       "--pins", config["pins"], "--input", str(request)]
            command += ["--artifacts", config["artifacts"]] if discovery else ["--inbox", config["inbox"]]
            try:
                result = run(command, cwd=scratch, stdin=DEVNULL, stdout=output, stderr=DEVNULL,
                             env={"LANG": "C", "PATH": "/usr/bin:/bin"}, timeout=min(30, remaining()), check=False)
            except (OSError, TimeoutExpired) as error:
                raise BridgeError("OMEGA_UNAVAILABLE", "The local native verifier is unavailable.", 503) from error
            output.seek(0)
            document = output.read(LIMIT + 1)
        if result.returncode or len(document) > LIMIT:
            raise BridgeError("OMEGA_UNAVAILABLE", "The local native verifier declined this request.", 409)
        value = json.loads(document)
        if not discovery:
            return {"inbox": value["inbox"]}
        # Filter the usable actions to the same explicitly enrolled wallet boundary.
        for record in value["operating_dependencies"]:
            record["contract"] = str(record["contract"])
            record["wallet_action"] = record["contract"] in config["contracts"]
        for job in value.get("service_jobs", ()):
            job["wallet_action"] = job["operation_ready"] is True and job["contract"] in config["contracts"]
        value["height"] = str(value["height"])
        return value
