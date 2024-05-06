import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ApplicationsRoutingModule } from './applications-routing.module';
import { ApplicationsComponent } from './applications.component';
import { SharedModule } from '../../shared/shared.module';
import { ApplicationReplyComponent } from './components/application-reply/application-reply.component';
import { ApplicationStatusComponent } from './components/application-status/application-status.component';


@NgModule({
  declarations: [
    ApplicationsComponent,
    ApplicationReplyComponent,
    ApplicationStatusComponent,
  ],
  imports: [
    CommonModule,
    ApplicationsRoutingModule,
    SharedModule,
  ]
})
export class ApplicationsModule { }
