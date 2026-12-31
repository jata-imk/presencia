import { Module } from "@nestjs/common";
import { env } from "../env.js";
import { JobsModule } from "../jobs/jobs.module.js";
import { AppConnectionsController } from "./app-connections.controller.js";
import { AppConnectionsRepository } from "./app-connections.repository.js";
import { AppConnectionsService } from "./app-connections.service.js";
import { ComposioProvider } from "./composio.provider.js";
import { EXTERNAL_APPS_PROVIDER, type ExternalAppsProvider } from "./external-apps.provider.js";
import { FakeExternalAppsProvider } from "./fake.provider.js";

// Las apps externas del creator (F12.9 PR8, ADR-035).
@Module({
  imports: [JobsModule],
  controllers: [AppConnectionsController],
  providers: [
    {
      provide: EXTERNAL_APPS_PROVIDER,
      useFactory: (): ExternalAppsProvider | null => {
        if (env.EXTERNAL_APPS_PROVIDER === "fake") return new FakeExternalAppsProvider();
        return env.COMPOSIO_API_KEY ? new ComposioProvider(env.COMPOSIO_API_KEY) : null;
      },
    },
    AppConnectionsRepository,
    AppConnectionsService,
  ],
  exports: [AppConnectionsService],
})
export class ExternalAppsModule {}
