/* SPDX-License-Identifier: Apache-2.0 */
import {execFile} from "node:child_process";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {isAbsolute, join} from "node:path";
import {promisify} from "node:util";

const runNative = promisify(execFile);
const identity = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const member = /^eip155:1:0x[0-9a-f]{40}$/;
const pin = /^[a-f0-9]{96}:[a-f0-9]{96}$/;
const bounded = 64 * 1024;

function absolute(value) {
  if (typeof value !== "string" || !isAbsolute(value)) throw Error("Native workbench requires operator-owned absolute paths");
  return value;
}

export function createNativeWorkbench(config, {run = runNative} = {}) {
  const paths = Object.fromEntries(["executable", "store", "genesis", "seals", "head"].map(
    name => [name, absolute(config[name])]
  ));
  if (typeof config.chain !== "string" || !pin.test(config.chain) || !Array.isArray(config.bindings)) {
    throw Error("Configure one pinned valueless workbench chain and explicitly enrolled member lanes");
  }
  const enrolled = new Map();
  for (const binding of config.bindings) {
    if (typeof binding.subject !== "string" || !member.test(binding.subject)
        || typeof binding.job !== "string" || !identity.test(binding.job)
        || typeof binding.actor !== "string" || !identity.test(binding.actor)) {
      throw Error("Native workbench binding has an invalid member, Job or account");
    }
    const key = JSON.stringify([binding.subject, binding.job]);
    if (enrolled.has(key)) throw Error("Native workbench member Job binding must be unique");
    enrolled.set(key, {actor:binding.actor, docket:binding.docket === undefined ? undefined : absolute(binding.docket)});
  }

  return async function nextUnsigned(subject, job) {
    if (typeof subject !== "string" || !member.test(subject) || typeof job !== "string" || !identity.test(job)) {
      throw Error("This Job is unavailable for the authenticated member");
    }
    const selected = enrolled.get(JSON.stringify([subject, job]));
    if (!selected) throw Error("This Job is unavailable for the authenticated member");
    const head = JSON.parse(await readFile(paths.head, "utf8"));
    if (head.chain !== config.chain || typeof head.height !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(head.height)
        || typeof head.tip !== "string" || !pin.test(head.tip)) {
      throw Error("Native workbench has no approved certified head");
    }
    const scratch = await mkdtemp(join(tmpdir(), "frontier-native-"));
    try {
      const data = join(scratch, "proposal.json");
      await writeFile(data, JSON.stringify({job, actor:selected.actor, docket:selected.docket}), {flag:"wx",mode:0o600});
      const args = ["next", "--store", paths.store, "--genesis", paths.genesis, "--seals", paths.seals,
        "--chain", config.chain, "--height", head.height, "--tip", head.tip, "--data", data];
      const response = await run(paths.executable, args, {
        cwd:scratch, timeout:30_000, maxBuffer:bounded, env:{PATH:process.env.PATH ?? "", LANG:"C"}, encoding:"utf8",
      });
      // Carry exact native integers as text. In particular, never parse a proposal with JSON.parse.
      const document = response.stdout.trimEnd();
      if (!/^\{[\x20-\x7e]*\}$/.test(document) || Buffer.byteLength(document) > bounded) {
        throw Error("Native workbench returned an invalid handoff");
      }
      return document;
    } finally {
      await rm(scratch, {force:true,recursive:true});
    }
  };
}
