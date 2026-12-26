import { Component, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Observable, Subscription, catchError, forkJoin, of } from 'rxjs';
import { HeaderService } from '../../../core/services/header.service';
import { HttpService } from '../../../core/services/http.service';
import { TokenStorageService } from '../../../core/services/token-storage.service';
import { ModalMessageComponent } from '../../../shared/components/modal-message/modal-message.component';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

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
  instituteInfo = {} as any;
  jobNature = [{ text: 'Full Time', value: true }, { text: 'Part Time', value: false }];
  jobLocation = [{ text: 'On Site', value: false }, { text: 'Online', value: true }];
  logo;
  minDate = new Date();
  action = '';
  jobId = 0;
  jobDetails;
  editorConfig = {
    toolbar: [
      ['bold', 'italic', 'underline', 'strike'],        // toggled buttons
      ['blockquote', 'code-block'],
      [{ 'header': 1 }, { 'header': 2 }],               // custom button values
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'direction': 'rtl' }],
      [{ 'size': ['small', false, 'large', 'huge'] }],  // custom dropdown
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }],
      [{ 'align': [] }],
    ]
  }
  constructor(
    private fb: FormBuilder,
    public _httpService: HttpService,
    public _modalService: NgbModal,
    private _headerService: HeaderService,
    public _tokenStorageService: TokenStorageService,
    public _datePipe: DatePipe,
    public _activeRoute: ActivatedRoute,

  ) { }
  ngOnInit() {
    this.initForm();
    this._activeRoute.queryParams.subscribe(params => {
      this.jobId = params['jobId'];
      this.action = params['action'];
      if (!this.jobId) {
        this.getLookups();
      }
      else {
        this.getJobDetails();
      }
      if (this.action == 'view')
        this._headerService.setTitle("Job Details");
      else if (this.action == 'edit')
        this._headerService.setTitle("Edit Job");
      else
        this._headerService.setTitle("Add New Job");
    })
  }
  getJobDetails() {
    let url = `${this._httpService.apiUrl.Jobs.GetJobs}?jobId=${this.jobId}`;
    this._httpService._spinnerService.show();
    this._httpService.get(url).subscribe({
      next: (response) => {
        this.jobDetails = response.data[0];
        this.f.patchValue(this.jobDetails);
        let obj = {
          instituteId: this.instituteInfo?.instituteID,
          cityID: this.jobDetails?.city?.lookupId,
          districtID: this.jobDetails?.distrct?.lookupId,
        }
        this.instituteInfo.instituteLogo = this.jobDetails?.jobIcon;
        this.getCities(this.jobDetails?.country?.lookupId);
        this.getDistricts(this.jobDetails?.city?.lookupId, 'change');
        this.f.patchValue(obj);
        if (this.action == 'view')
          this.f.disable();
      },
    }).add(() => this._httpService._spinnerService.hide());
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
    const institute = this._httpService.get(this._httpService.apiUrl.Institutes.GetRegisteredInstitutes + `?instituteId=${this._tokenStorageService.getUser.instituteId}`).pipe(catchError(error => of(error)));
    forkJoin([institute]).subscribe((data) => {
      this.instituteInfo = data[0].data[0];
      this.getCities(this.instituteInfo?.instituteCountry?.lookupId)
      this.getDistricts(this.instituteInfo?.instituteCity?.lookupId)
      this._httpService._spinnerService.hide();
    });
  }
  getCities(countryId) {
    this._httpService.get(`2?Take=1000&parentId=${countryId}`, 'baseUrl1').subscribe(response => {
      this.cities = response.data;
    })
  }
  getDistricts(cityId, from = '') {
    this._httpService.get(`3?Take=1000&parentId=${cityId}`, 'baseUrl1').subscribe(response => {
      this.districts = response.data;
      if (from !== 'change') {
        this.patchValueToForm();
      }
    })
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
  handleCityChange(event) {
    this.districts = [];
    this.getDistricts(event?.id, 'change');
    this.f.get('districtID').setValue(null);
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
    if (this.action == 'edit') {
      formData.append('jobId', this.jobDetails?.jobID);
      url = this._httpService.post(this._httpService.apiUrl.Jobs.EditNewJob, formData);
    }
    url.subscribe({
      next: response => {
        if (response.isSuccess) {
          this.responseModal('success', 'Job has been saved successfully');
          this._httpService._helperService.navigateToRoute('/jobs');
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
