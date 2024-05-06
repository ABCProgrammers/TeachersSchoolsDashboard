import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { HttpService } from '../../../../core/services/http.service';
import { ModalMessageComponent } from '../../../../shared/components/modal-message/modal-message.component';
import { FormControl } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';

@Component({
  selector: 'app-application-status',
  templateUrl: './application-status.component.html',
  styleUrls: ['./application-status.component.scss']
})
export class ApplicationStatusComponent {
  @Input() data;
  @Output() eventData = new EventEmitter();
  status = new FormControl(null);
  statusList = [];
  constructor(
    public _activeModal: NgbActiveModal,
    public _httpService: HttpService,
    public _modalService: NgbModal,
  ) {
  }
  ngOnInit() {
    this.getLookups();
    this.status.setValue(this.data?.row?.status?.lookupId);
  }
  getLookups() {
    this._httpService._spinnerService.show();
    const status = this._httpService.get(`4?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    forkJoin([status]).subscribe((data) => {
      this.statusList = data[0].data;
      this._httpService._spinnerService.hide();
    });
  }
  changeStatus() {
    let formData = new FormData();
    formData.append("jobApplicantID", this.data.row?.jobApplicantID);
    formData.append("status", this.status.value);
    this._httpService._spinnerService.show();
    this._httpService.post(this._httpService.apiUrl.Jobs.SeeJobApplicant, formData).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.responseModal('success', 'Status changed done successfully!');
          this._activeModal.close();
          this.eventData.emit(true);
        }
      },
    }).add(() => { this._httpService._spinnerService.hide() });
  }
  responseModal(type, message) {
    const ref = this._modalService.open(ModalMessageComponent);
    ref.componentInstance.type = type;
    ref.componentInstance.message = message;
  }
}
