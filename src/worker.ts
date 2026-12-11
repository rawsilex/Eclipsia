import { app } from './server/app';
import type { Env } from './server/env';
import { syncUpstreamManifest } from './server/upstream';

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> | Response {
    return app.fetch(request, env, ctx);
  },

  scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): void {
    ctx.waitUntil(syncUpstreamManifest(env));
  },
} satisfies ExportedHandler<Env>;
