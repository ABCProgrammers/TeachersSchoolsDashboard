
import { Component} from "@angular/core";
import { IMenu } from "./IMenu";
import { HeaderService } from "../../core/services/header.service";
import { Router } from "@angular/router";
@Component({
  selector: "app-side-bar",
  templateUrl: "./side-bar.component.html",
  styleUrls: ["./side-bar.component.scss"],
})

export class SideBarComponent {
  windowsWidth = 0;
  menu: IMenu[] = [];
  isCollapsed = false;
  menuList = [];
  //@HostListener('window:resize', ['$event'])
  //onResize(event: Event) {
  //  this.updateWindowWidth();
  //}
  floatClass = {};
  constructor(
    private _headerService: HeaderService,
    public _router: Router,
  ) {
  }
  ngOnInit() {
    this._headerService.isHeaderCollpased.subscribe((value: any) => {
      this.isCollapsed = value;
    });
    this.setMenus();
  }

  SideNavToggle() {
    this.isCollapsed = true;
    this._headerService.isHeaderCollpased.next(this.isCollapsed);
  }
  setMenus() {
    this.menuList = [
      {
        name: 'Dashboard',
        iconLight: '',
        iconDark: '/assets/images/left-menu/dashboard-dark.svg',
        routeName: '/dashboard',
        hasSubMenu: false,
        subMenu: []
      },
      {
        name: 'Profile',
        iconLight: '',
        iconDark: '/assets/images/left-menu/user-dark.svg',
        routeName: '/profile',
        hasSubMenu: false,
        subMenu: []
      },
      {
        name: 'Jobs',
        iconLight: '',
        iconDark: '/assets/images/left-menu/folder-dark.svg',
        routeName: '/jobs',
        hasSubMenu: false,
        subMenu: []
      },
      {
        name: 'Applications',
        iconLight: '',
        iconDark: '/assets/images/left-menu/list-dark.svg',
        routeName: '/applications',
        hasSubMenu: false,
        subMenu: []
      },
    ]
  }
  toggleSubMenu(menuItem: any): void {
    if (menuItem.subMenu) {
      menuItem.subMenuVisible = !menuItem.subMenuVisible;
    }
  }
  logout() {
    let redirectURL = localStorage.getItem("redirectUrl");
    window.location.replace(redirectURL);
    localStorage.clear();
    localStorage.setItem("redirectUrl", redirectURL);
  }
}



























//import { Component, EventEmitter, Input, Output } from "@angular/core";
//import { faHome } from "@fortawesome/free-solid-svg-icons";
//import { IMenu } from "./IMenu";
//import { environment } from "../../../environments/environment";
//import { Router } from "@angular/router";
//import { HelperService } from "../../core/services/helper.service";

//export enum ChildrenMenuEnum {
//  SPARE_PARTS_ORDERS = 1,
//  SPARE_PARTS_LIBRARY = 2,
//  SETTINGS = 3
//}

//@Component({
//  selector: "app-side-bar",
//  templateUrl: "./side-bar.component.html",
//  styleUrls: ["./side-bar.component.scss"],
//})

//export class SideBarComponent {
//  home = faHome;
//  menu: IMenu[] = [];
//  @Input() sideNavStatus: boolean = true;
//  @Output() sideNavToggled = new EventEmitter<boolean>();
//  @Output() titleOfPage = new EventEmitter<string>();
//  env = environment;
//  isShowLookups = true;
//  constructor(private router: Router, private _helperService: HelperService,) {

//  }
//  ngOnInit() {
//    this.initMenu();
//  }

//  initMenu() {
//    this.menu = [
//      {
//        name: "Suppliers Management",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-suppliers",
//      },
//      {
//        name: "Items Categories",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-categories",
//      },
//      {
//        name: "Warehouses Management",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-locations",
//      },
//      {
//        name: "Items Name",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-name",
//      },
//      {
//        name: "Items Bundle",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-bundle",
//      },
//      {
//        name: "Items Tariff",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items-tariff",
//      },
//      {
//        name: "Items",
//        iconLight: "/assets/images/icons/menu/notes.svg",
//        routeName: "/items",
//      },
//    ];
//  }
//  logout() {
//    const items = { ...localStorage };
//    for (var item in items) {
//      if (item !== 'rememberme')
//        localStorage.removeItem(item);
//    }
//    this._helperService.navigateToRoute('/login');
//  }
//}
