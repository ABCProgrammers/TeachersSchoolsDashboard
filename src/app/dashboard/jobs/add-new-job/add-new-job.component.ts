import { Component, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable, Subscription, catchError, forkJoin, of } from 'rxjs';
import { HeaderService } from '../../../core/services/header.service';
import { HttpService } from '../../../core/services/http.service';
import { TokenStorageService } from '../../../core/services/token-storage.service';
import { ModalMessageComponent } from '../../../shared/components/modal-message/modal-message.component';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-add-new-job',
  templateUrl: './add-new-job.component.html',
  styleUrls: ['./add-new-job.component.scss']
})
export class AddNewJobComponent {
  formGroup: FormGroup;
  cities = [];
  districts = [];
  subscriptions = new Subscription();
  instituteInfo;
  jobNature = [{ text: 'Full Time', value: true }, { text: 'Part Time', value: false }];
  jobLocation = [{ text: 'On Site', value: false }, { text: 'Online', value: true }];
  logo;
  constructor(
    private fb: FormBuilder,
    public _httpService: HttpService,
    public _modalService: NgbModal,
    private _headerService: HeaderService,
    public _tokenStorageService: TokenStorageService,
    public _datePipe: DatePipe,

  ) { }
  ngOnInit() {
    this.getLookups();
    this.initForm();
    this._headerService.setTitle("Add New Job");
  }
  initForm() {
    this.formGroup = this.fb.group({
      instituteId: [''],
      instituteName: ['', [Validators.required]],
      instituteName_AR: ['', [Validators.required]],
      positionTitle: ['', [Validators.required]],
      positionTitle_AR: ['', [Validators.required]],
      requiredExperienceYears: ['', [Validators.required]],
      jobRequirements: ['', [Validators.required]],
      jobRequirements_AR: ['', [Validators.required]],
      jobDetails: ['', [Validators.required]],
      jobDetails_AR: ['', [Validators.required]],
      jobConditions: ['', [Validators.required]],
      jobConditions_AR: ['', [Validators.required]],
      fullTime: [null, [Validators.required]],
      online: [null, [Validators.required]],
      cityID: [null, [Validators.required]],
      districtID: [null, [Validators.required]],
      jobAddress: ['', [Validators.required]],
      closedAt: ['', [Validators.required]],
      status: [true],
    })
  }
  handleControlValueChange(name1, name2) {
    let controlOne = this.f.get(name1);
    let controltwo = this.f.get(name2);
    if (controlOne.value) {
      controltwo.clearValidators();
      controltwo.updateValueAndValidity();
    }
    else if (controltwo.value) {
      controlOne.clearValidators();
      controlOne.updateValueAndValidity();
    }
    else if (!controlOne.value && !controltwo.value) {
      controlOne.addValidators([Validators.required]);
      controlOne.updateValueAndValidity();
    }
  }
  getLookups() {
    this._httpService._spinnerService.show();
    const city = this._httpService.get(`2?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    const institute = this._httpService.get(this._httpService.apiUrl.Institutes.GetRegisteredInstitutes + `?instituteId=${this._tokenStorageService.getUser.instituteId}`).pipe(catchError(error => of(error)));
    const district = this._httpService.get(`3?Take=1000`, 'baseUrl1').pipe(catchError(error => of(error)));
    forkJoin([city, institute, district]).subscribe((data) => {
      this.cities = data[0].data;
      this.instituteInfo = data[1].data[0];
      this.districts = data[2].data;
      this.patchValueToForm();
      this._httpService._spinnerService.hide();
    });
  }
  patchValueToForm() {
    let obj = {
      instituteId: this.instituteInfo?.instituteID,
      instituteName: this.instituteInfo?.instituteNameEN,
      instituteName_AR: this.instituteInfo?.instituteNameAR,
      cityID: this.instituteInfo?.instituteCity?.lookupId,
      districtID: this.instituteInfo?.instituteDistrict?.lookupId,
      jobAddress: this.instituteInfo?.instituteAddress,
    }
    this.f.patchValue(obj);
  }


  onFileChange(event) {
    let files = [...event.target.files];
    if (files.length > 0) {
      let isInvalid = this._httpService._helperService.checkInvalidImageFormat(files);
      if (!isInvalid) {
        files.forEach((file: File) => {
          this._httpService._helperService.fileToBase64(file).then(response => {
            this.logo = response;
          })
        })
      }
    }
  }
  handleSubmit() {
    if (this.f.invalid) {
      this.f.markAllAsTouched();
      return
    }
    this._httpService._spinnerService.show();
    let value = this.f.value;
    let formData = this._httpService._helperService.convertFormGroupToFormData(this.f, ['status', 'closedAt']);
    let date = this._datePipe.transform(value.closedAt, 'yyyy-MM-dd');
    formData.append('closedAt', date);
    formData.append('status', value.status ? '14' : '15');
    formData.append('JobIcon', this.logo?.file || '');
    let url: Observable<any>;
    url = this._httpService.post(this._httpService.apiUrl.Jobs.AddNewJob, formData);
    url.subscribe({
      next: response => {
        if (response.isSuccess) {
          this.responseModal('success', 'Job has been posted successfully');
        }
        else
          this.responseModal('error', response.error.messageEn);
      },
      error: err => {
        this.responseModal('error', err.messageEn);
      }
    }).add(() => { this._httpService._spinnerService.hide() })
  }
  responseModal(type, message) {
    const ref = this._modalService.open(ModalMessageComponent);
    ref.componentInstance.type = type;
    ref.componentInstance.message = message;
  }
  get f() {
    return this.formGroup;
  }
}
