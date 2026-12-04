import {match, equal, rejects} from "node:assert/strict";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {test} from "node:test";
import {createNativeWorkbench} from "../native-workbench.mjs";

test("native handoff preserves exact values and refuses cross-member use", async () => {
  const root = await mkdtemp(join(tmpdir(), "workbench-test-"));
  try {
    const subject = "eip155:1:0x" + "1".repeat(40);
    const other = "eip155:1:0x" + "2".repeat(40);
    const chain = "3".repeat(96) + ":" + "4".repeat(96);
    const head = join(root, "head.json");
    await writeFile(head, JSON.stringify({chain, tip:chain, height:"9007199254740993"}));
    let invoked = 0;
    const config = {executable:join(root, "companion"), store:root, genesis:join(root, "genesis.json"),
      seals:root, head, chain, bindings:[{subject, job:"job-1", actor:"worker"}]};
    const handler = createNativeWorkbench(config, {run:async (command, args, options) => {
      invoked++;
      equal(command, config.executable);
      equal(args[0], "next");
      equal(args[args.indexOf("--height") + 1], "9007199254740993");
      const data = JSON.parse(await readFile(args.at(-1), "utf8"));
      equal(data.actor, "worker");
      equal(data.job, "job-1");
      equal(Object.hasOwn(options.env, "AUTHORIZATION"), false);
      return {stdout:'{"amount":9007199254740993}\n'};
    }});
    await rejects(handler(other, "job-1"), /unavailable/);
    await rejects(handler(subject, "../job-1"), /unavailable/);
    equal(invoked, 0);
    match(await handler(subject, "job-1"), /9007199254740993/);
    equal(invoked, 1);
    await writeFile(head, JSON.stringify({chain:"foreign", tip:chain, height:"1"}));
    await rejects(handler(subject, "job-1"), /approved certified head/);
    equal(invoked, 1);
  } finally {
    await rm(root, {recursive:true,force:true});
  }
});
