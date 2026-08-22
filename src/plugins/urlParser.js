import appData from './appData';
import UrlParam from 'src/plugins/urlParam';

window.logss = 0;
let console1 = (function (oldCons) {
  return {
    log: function (text) {
      if (urlParser.paramVal.log == 1) oldCons.log(text);
      // Your code
    },
    info: function (text) {
      oldCons.info(text);
      // Your code
    },
    warn: function (text) {
      if (urlParser.paramVal.log == 1) oldCons.warn(text);
      // Your code
    },
    error: function (text) {
      oldCons.error(text);
      // Your code
    },
    debug: function (text) {
      oldCons.debug(text);
    },
    assert: function (text) {
      oldCons.assert(text);
    },
  };
})(window.console);
let isLocalHost = false
if (location.host === 'localhost:308' || location.host === '127.0.0.1:507' || location.host === 'localhost:307' || location.host === 'localhost:8003') isLocalHost = true

if (!isLocalHost) {
  window.console = console1
  // if (!window.config) window.console = console
  // if (window.config && !config.log) window.console = console;
}


const urlParser = {
  tmpParam: {
    userPID: false,
    userName: false,
    meetID: false,
    directJoin: false,
    password: false,
    role: false,
    lang: false,
    log: false,
    theme: false,
  },
  param: new UrlParam(),
  paramVal: new UrlParam(),
  getUrlParam: function () {
    let meetID = this.getParameterByName('m');
    let userID = this.getParameterByName('u');
    if (!meetID) meetID = 1;
    if (!userID) userID = 3;
  },
  getParameterByName: function (name, url = window.location.href) {
    name = name.replace(/[\[\]]/g, '\\$&');
    const regex = new RegExp('[?&]' + name + '(=([^&#]*)|&|#|$)');
    const results = regex.exec(url);
    if (!results) return false;
    if (!results[2]) return false;
    let t = decodeURIComponent(results[2].replace(/\+/g, ' '));
    t = this.trim(t);
    return t;
  },
  getMeetIdFromUrl: function () {
    const m = this.getParameterByName('m');
    if (m != null && m != '') {
      return Number(m.trim());
    }
    const url = window.location.pathname;

    const urlPart = url.split('/');
    if (urlPart.length < 3) return false;
    if (urlPart[1] != 'room') return false;
    const meetID = urlPart[2];
    // for (var i = 0; i < urlPart.length; i++){
    //     console.log(i + ' ' + urlPart[i])
    // }
    return Number(meetID.trim());
  },
  getUserPidFromUrl: function () {
    const m = this.getParameterByName('userpid');
    if (m && m !== '') {
      return m.trim();
    }
    const url = window.location.pathname;

    const urlPart = url.split('/');
    if (urlPart.length < 3) return false;
    let pageName = urlPart[1]
    let userPid = ''
    if (pageName !== 'room' && pageName !== 'user') return false;

    if (pageName === 'user') {
      userPid = urlPart[2];
    }
    if (pageName === 'room') {
      if (urlPart.length < 3) return false;
      userPid = urlPart[3];

    }
    if (userPid == null || userPid === '') {
      return false;
    }
    userPid = userPid.trim();
    if (userPid.length < 10) return false;

    // for (var i = 0; i < urlPart.length; i++){
    //     console.log(i + ' ' + urlPart[i])
    // }
    return userPid;
  },

  setParameter: function () {
    console.log('setParameter called');

    this.paramVal = new UrlParam();
    this.param.userPID = this.getUserPidFromUrl();
    this.param.meetID = this.getMeetIdFromUrl();
    this.param.userName = this.getParameterByName('user');

    this.param.role = this.getParameterByName('role');
    this.param.password = this.getParameterByName('pass');
    this.param.lang = this.getParameterByName('lang');
    this.param.directJoin = this.getParameterByName('d');
    this.param.log = this.getParameterByName('log');
    this.param.theme = this.getParameterByName('theme')
    this.setHost();

    let p = this.param;
    if (p.role != false) this.paramVal.role = Number(p.role);
    if (p.password != false) this.paramVal.password = p.password;
    if (p.userName != false) this.paramVal.userName = p.userName;
    if (p.lang != false) this.paramVal.lang = p.lang;
    if (p.directJoin != false) this.paramVal.directJoin = p.directJoin;
    if (p.userPID != false) this.paramVal.userPID = p.userPID;
    if (p.meetID != false) this.paramVal.meetID = p.meetID;
    if (p.log != false) this.paramVal.log = Number(p.log);
    if (p.theme != false) this.paramVal.theme = p.theme;
    console.log(this.paramVal);

  },

  trim: function (s) {
    if (!s) return false;
    s = s.trim();
    if (s === '') return false;
    return s;
  },

  setHost: function () {
    if (window.config)
      appData.config = window.config;

    const host = window.location.host;
    const protocol = window.location.protocol;
    appData.host = window.location.origin; // "http://localhost:4200"

    if (appData.config.host != '' && appData.config.host != 'default') {
      appData.host = config.host;
    } else {
      // if (appData.host.includes('localhost') || appData.host.includes('127.0.0.1')) appData.host = 'http://localhost:8000';
    }
  },

  getSfuUrlFromPageUrl: function () {
    const regEx = new RegExp('http', 'g');
    let wsUrl = appData.host.replace(regEx, 'ws');
    wsUrl = wsUrl + '/sfu';
    return wsUrl;
  },

  GetSfuHost: function (url) {
    if (url != '' && url != 'default') return url;
    return appData.host + '/sfu';

    if (appData.config.replace_server_sfu_url) {
      if (appData.host.includes('localhost') || appData.host.includes('127.0.0.1')) {
        return 'ws://localhost:7880';
      }
      return this.getSfuUrlFromPageUrl();
    } else {
      if (url != '' && url != 'default') return url;
      return this.getSfuUrlFromPageUrl();
    }
  },
};
export default urlParser;
