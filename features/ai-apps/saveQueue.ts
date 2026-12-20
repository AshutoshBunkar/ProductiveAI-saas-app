import type { Config } from "./config";

type Result = {success:true;revision:number} | {success:false;error:string};

// At most one request per app is in flight. New edits replace only the queued snapshot.
export function createSaveQueue(initialRevision:number, write:(revision:number, config:Config)=>Promise<Result>,
  report:(status:"saving"|"saved"|"failed", error?:string)=>void) {
  let revision = initialRevision;
  let queued:Config|undefined;
  let running = false;
  let timer:ReturnType<typeof setTimeout>|undefined;
  async function flush() {
    clearTimeout(timer);
    if (running || !queued) return;
    running = true;
    report("saving");
    try {
      while (queued) {
        const snapshot:Config = queued;
        const result = await write(revision,snapshot);
        if (!result.success) {
          report("failed",result.error);
          return;
        }
        revision = result.revision;
        if (queued===snapshot) queued=undefined;
      }
      report("saved");
    } catch {
      report("failed","Your changes are still in this tab. Check your connection and retry.");
    } finally {
      running = false;
    }
  }
  return {
    dirty:()=>!!queued,
    enqueue(config:Config) {
      queued=config;
      clearTimeout(timer);
      report("saving");
      timer=setTimeout(flush,600);
    },
    flush,
  };
}
