import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { TestComponent } from "./test/test.component";
import { AuthGuard } from "../core/guards/auth.guard";

const routes: Routes = [
  { path: "test", component: TestComponent },
  {
    path: "",
    canActivate: [AuthGuard],
    children: [
      {
        path: "jobs", loadChildren: () => import("./jobs/jobs.module").then((m) => m.JobsModule),
      },
      {
        path: "applications", loadChildren: () => import("./applications/applications.module").then((m) => m.ApplicationsModule),
      },
      {
        path: "profile", loadChildren: () => import("./profile/profile.module").then((m) => m.ProfileModule),
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule { }
