import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { HttpService } from '../../../../core/services/http.service';
import { ModalMessageComponent } from '../../../../shared/components/modal-message/modal-message.component';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'app-application-reply',
  templateUrl: './application-reply.component.html',
  styleUrls: ['./application-reply.component.scss']
})
export class ApplicationReplyComponent {
  @Input() data;
  @Output() eventData = new EventEmitter();
  replyText = new FormControl();
  constructor(
    public _activeModal: NgbActiveModal,
    public _httpService: HttpService,
    public _modalService: NgbModal,
  ) {
  }
  ngOnInit() {
    this.replyText.setValue(this.data?.row?.replyText);
  }
  submitReply() {
    let formData = new FormData();
    formData.append("jobApplicantID", this.data.row?.jobApplicantID);
    formData.append("replyText", this.replyText.value);
    this._httpService._spinnerService.show();
    this._httpService.post(this._httpService.apiUrl.Jobs.SeeJobApplicant, formData).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.responseModal('success', 'Action done successfully!');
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
