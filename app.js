/* =========================================================
   든든파트너스 전산 · 화면 로직
   · 보험사 46개사(손해/생명/공제 · 가나다) + 상세 팝업
   · 영업툴: 업무 링크 · 내장 계산기 15종 · 인수·수술·상병 검색
   ========================================================= */
(function () {
  "use strict";

  var D = window.DD_DATA || { companies: [], kcd: [], surgeryRows: [], disNames: [], dis: [], folders: [] , surgStatus: []};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var num = function (el) { var n = parseFloat(String((el && el.value) || "").replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : 0; };
  var won = function (n) { if (!isFinite(n)) return "—"; var r = Math.round(n); return (r < 0 ? "-" : "") + Math.abs(r).toLocaleString("ko-KR") + "원"; };
  var man = function (n) { if (!isFinite(n)) return "—"; return Math.round(n / 10000).toLocaleString("ko-KR") + "만원"; };
  var SVG_LOGO = { "ibk-pension": 1, "kyowon": 1, "mg": 1 };

  function logoTag(c) {
    var ext = SVG_LOGO[c.logo] ? "svg" : "png";
    return '<img src="logos/' + c.logo + "." + ext + '" alt="' + esc(c.name) + '" loading="lazy">';
  }

  /* ═══════════════ 보험사 목록 ═══════════════ */
  var GROUPS = ["손해보험", "생명보험", "공제"];
  var GROUP_DESC = {
    "손해보험": "손해보험사 · 다이렉트 · 디지털",
    "생명보험": "생명보험사 · 연금 · 처브·교원 포함",
    "공제": "공제회 · 우체국·교직원·새마을금고·수협·신협"
  };
  var companies = D.companies || [];
  var sectionsEl = $("#coSections");
  var countEl = $("#coCount");

  function cardHTML(c) {
    return '<button class="co" type="button" data-name="' + esc(c.name) + '">' +
      '<span class="co-logo">' + logoTag(c) + "</span>" +
      '<span class="nm">' + esc(c.name) + "</span></button>";
  }

  function renderCompanies(q) {
    var query = String(q || "").replace(/\s/g, "").toLowerCase();
    var html = "", total = 0;
    GROUPS.forEach(function (g) {
      var list = companies.filter(function (c) {
        if (c.group !== g) return false;
        if (!query) return true;
        var hay = (c.name + " " + (c.aliases || "")).replace(/\s/g, "").toLowerCase();
        return hay.indexOf(query) > -1;
      });
      if (!list.length) return;
      total += list.length;
      html += '<section class="group"><div class="group-head"><h2>' + g + "</h2>" +
        '<span class="gcount">' + list.length + '</span><span class="gline"></span>' +
        '<span class="gdesc">' + GROUP_DESC[g] + "</span></div>" +
        '<div class="grid">' + list.map(cardHTML).join("") + "</div></section>";
    });
    sectionsEl.innerHTML = html || '<div class="empty">검색 결과가 없습니다.</div>';
    countEl.textContent = total + "개사";
  }
  renderCompanies("");
  $("#coSearch").addEventListener("input", function (e) { renderCompanies(e.target.value); });

  /* 모달 공통 */
  function openOverlay(el) { el.classList.add("open"); document.body.style.overflow = "hidden"; }
  function closeOverlay(el) { el.classList.remove("open"); document.body.style.overflow = ""; }
  $$(".overlay").forEach(function (ov) {
    ov.addEventListener("click", function (e) { if (e.target === ov) closeOverlay(ov); });
    $$("[data-close]", ov).forEach(function (b) { b.addEventListener("click", function () { closeOverlay(ov); }); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") $$(".overlay.open").forEach(closeOverlay);
  });

  var coOverlay = $("#coOverlay"), coBody = $("#coBody"), coTitle = $("#coTitle");

  function linkCell(url, text) {
    var isTel = String(url).indexOf("tel:") === 0;
    return '<a href="' + esc(url) + '"' + (isTel ? "" : ' target="_blank" rel="noopener"') +
      ' style="color:var(--ink);border-bottom:1px solid var(--line)">' + esc(text) + "</a>";
  }

  function companyHTML(c) {
    var h = '<div class="co-head"><span class="lg">' + logoTag(c) + "</span><div>" +
      "<h3>" + esc(c.name) + "</h3><p>" + esc(c.group) + (c.slug ? " · " + esc(c.slug) : "") + "</p></div></div>";

    if (!c.actions && !c.tel) {
      h += '<p class="soft-note">이 보험사의 전산·고객센터·청구 정보는 아직 정리 전입니다.<br>' +
        "필요한 항목을 알려주시면 다른 보험사와 같은 형식으로 채워 드립니다.</p>";
      return h;
    }

    var acts = [];
    (c.actions || []).forEach(function (a) {
      if (!a[2]) return;
      var label = a[0] === "login" ? "전산접속" : a[0] === "manual" ? "약관" : a[0] === "claim" ? "청구양식" : (a[1] || "바로가기");
      acts.push([label, a[2]]);
    });
    if (acts.length) {
      h += '<div class="block" style="border-top:0;padding-top:0;margin-top:0"><h4>전산 · 약관 · 청구</h4>';
      acts.forEach(function (r) {
        h += '<a class="link-row" href="' + esc(r[1]) + '" target="_blank" rel="noopener">' +
          '<div><div class="lr-t">' + esc(r[0]) + '</div><div class="lr-s">' + esc(r[1]) + "</div></div>" +
          '<span class="lr-go">↗</span></a>';
      });
      h += "</div>";
    }

    if ((c.tel || []).length) {
      h += '<div class="block"><h4>연락처</h4><dl class="kv">';
      c.tel.forEach(function (t) {
        h += "<dt>" + esc(t[0]) + "</dt><dd>" + linkCell("tel:" + String(t[1]).replace(/[^0-9]/g, ""), t[1]) + "</dd>";
      });
      h += "</dl></div>";
    }

    if (c.home || c.mail || c.browsers) {
      h += '<div class="block"><h4>기타</h4><dl class="kv">';
      if (c.home) h += "<dt>홈페이지</dt><dd>" + linkCell(c.home, String(c.home).replace(/^https?:\/\//, "")) + "</dd>";
      if (c.mail) h += '<dt>등기우편</dt><dd style="font-weight:500">' + esc(c.mail) + "</dd>";
      if (c.browsers) h += '<dt>지원 브라우저</dt><dd style="font-weight:500">' + esc(c.browsers) + "</dd>";
      h += "</dl></div>";
    }

    if ((c.card || []).length) {
      h += '<div class="block"><h4>카드납 정보' + (c.cardStatus ? " · " + esc(c.cardStatus) : "") + "</h4>" +
        '<table class="tbl">' + c.card.map(function (r) {
          return "<tr><th>" + esc(r[0]) + "</th><td>" + esc(r[1]) + "</td></tr>";
        }).join("") + "</table>" +
        '<p class="soft-note" style="margin-top:10px">참고용입니다. 정확한 내용은 보험사 담당자에게 확인하세요.</p></div>';
    }
    return h;
  }

  sectionsEl.addEventListener("click", function (e) {
    var btn = e.target.closest(".co");
    if (!btn) return;
    var name = btn.getAttribute("data-name");
    var c = null;
    for (var i = 0; i < companies.length; i++) if (companies[i].name === name) c = companies[i];
    if (!c) return;
    coTitle.textContent = c.name;
    coBody.innerHTML = companyHTML(c);
    openOverlay(coOverlay);
  });

  /* ═══════════════ 화면 전환 ═══════════════ */
  var viewHome = $("#viewHome"), viewTools = $("#viewTools"), heroEl = $("#hero");
  function showTools() { heroEl.hidden = true; viewHome.hidden = true; viewTools.hidden = false; window.scrollTo(0, 0); }
  function showHome() { heroEl.hidden = false; viewTools.hidden = true; viewHome.hidden = false; window.scrollTo(0, 0); }
  $("#btnTools").addEventListener("click", showTools);
  $("#railTools").addEventListener("click", showTools);
  $("#backHome").addEventListener("click", showHome);
  $("#btnInsurers").addEventListener("click", function () {
    showHome();
    var el = $("#insurers");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ═══════════════ 내장 도구 정의 ═══════════════ */
  var TOOLS = [
    { id: "silbi", cat: "보험계산기", name: "실손보험금 계산기", sub: "1~5세대 자기부담·공제 반영", ic: "실", gold: true, render: toolSilbi },
    { id: "insage", cat: "보험계산기", name: "보험나이 계산기", sub: "생일 6개월 경과 +1세", ic: "나", render: toolInsAge },
    { id: "insage2", cat: "보험계산기", name: "보험나이 (보험학교 기준)", sub: "같은 계산기 · 보험학교 기준", ic: "나", badge: "같은 계산기", render: toolInsAge },
    { id: "bmi", cat: "보험계산기", name: "BMI 계산기", sub: "비만도·표준체중", ic: "B", render: toolBmi },

    { id: "money", cat: "금융계산기", name: "화폐가치 계산기", sub: "물가 반영 현재가치", ic: "화", render: toolMoney },
    { id: "loan", cat: "금융계산기", name: "대출 이자 계산기", sub: "원리금균등·원금균등·만기일시", ic: "대", render: toolLoan },
    { id: "saving", cat: "금융계산기", name: "예/적금 이자 계산기", sub: "세후 이자·만기금액", ic: "적", render: toolSaving },
    { id: "salary", cat: "금융계산기", name: "연봉 실수령액 계산기", sub: "4대보험·소득세 반영", ic: "연", render: toolSalary },
    { id: "earned", cat: "금융계산기", name: "간편 근로소득세", sub: "연간 결정세액", ic: "근", render: toolEarned },
    { id: "comp", cat: "금융계산기", name: "간편 종합소득세", sub: "사업·기타소득", ic: "종", render: toolComp },
    { id: "inherit", cat: "금융계산기", name: "간편 상속세", sub: "공제·누진세율", ic: "상", render: toolInherit },
    { id: "card", cat: "금융계산기", name: "카드/현금 소득공제", sub: "총급여 25% 초과분", ic: "카", render: toolCard },
    { id: "vat", cat: "금융계산기", name: "부가세/공급가액", sub: "10% 역산", ic: "부", render: toolVat },

    { id: "disease", cat: "보험금청구·인수", name: "인수예외질환 검색", sub: "보험사별 인수 기준", ic: "인", gold: true, render: toolDisease },
    { id: "surgery", cat: "보험금청구·인수", name: "수술분류표 검색", sub: "1~5종 / 1~8종", ic: "수", render: toolSurgery },
    { id: "kcd", cat: "보험금청구·인수", name: "상병코드(KCD) 검색", sub: "KCD-8 3단 분류 1,675개", ic: "상", render: toolKcd }
  ];

  var LINKS = {
    "보험금청구·인수": [
      { name: "병원/약국찾기", sub: "건강보험심사평가원", url: "https://www.hira.or.kr/ra/hosp/getHealthMap.do?WT.gnb=%EB%B3%91%EC%9B%90+%C2%B7+%EC%95%BD%EA%B5%AD%EC%B0%BE%EA%B8%B0&pgmid=HIRAA030002010000#a" },
      { name: "실손24 (전산간편청구)", sub: "보험사 실손 청구 한 번에", url: "https://www.silson24.or.kr/claim/web/" },
      { name: "숨은보험금찾기", sub: "생명보험협회", url: "https://cont.insure.or.kr/cont_web/intro.do" },
      { name: "질병코드 검색 (KOICD)", sub: "외부 · 진단코드 확인", url: "https://www.koicd.kr/mobile/main.do", badge: "외부" }
    ],
    "실손보험": [
      { name: "실비 보험료 비교공시", sub: "손해보험협회 공시실", url: "https://kpub.knia.or.kr/productDisc/lostHealth/lostHealthDisclosure.do", badge: "기존" },
      { name: "실손 인수기준 확인", sub: "손해보험협회 공시실 (같은 주소)", url: "https://kpub.knia.or.kr/productDisc/lostHealth/lostHealthDisclosure.do", badge: "같은 주소" }
    ],
    "자동차보험": [
      { name: "대면 간편견적", sub: "손해보험협회", url: "https://kpub.knia.or.kr/carInsuranceDisc/insurance/carInsurance.do" },
      { name: "보험다모아 비교견적", sub: "보험 비교 공시", url: "https://e-insmarket.or.kr/aimt/aimtRealIntro.knia" },
      { name: "자동차보험 할인·할증 조회", sub: "보험개발원 홈", url: "https://www.kidi.or.kr/home/homeIndex.do", badge: "기존" },
      { name: "할인/할증요인 조회", sub: "보험개발원 조회 직링크", url: "https://prem.kidi.or.kr:1443/", badge: "직링크" },
      { name: "보험개발원 등록", sub: "iics.kidi.or.kr", url: "https://iics.kidi.or.kr/insuUserReal/viewInsuUserReal.do" },
      { name: "과실비율 정부포털", sub: "자동차사고 과실비율 인정기준", url: "https://accident.knia.or.kr/", badge: "기존" },
      { name: "과실비율 정보포털", sub: "과실비율 인정기준 (같은 주소)", url: "https://accident.knia.or.kr/", badge: "같은 주소" }
    ],
    "화재보험": [
      { name: "특수건물 정보조회", sub: "한국화재보험협회", url: "https://bridge.kfpa.or.kr/#/" },
      { name: "건축물대장", sub: "정부24", url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=15000000098&HighCtgCD=A02004002&Mcode=10205" },
      { name: "승강기 정보 열람", sub: "승강기안전공단", url: "https://www.elevator.go.kr/opn/MainPage.do" }
    ],
    "온라인공문서": [
      { name: "정부24 (등본·초본)", sub: "주민등록 등·초본", url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13100000015&HighCtgCD=A01010001&tp_seq=01&Mcode=10200" },
      { name: "홈택스 (소득금액증명)", sub: "국세청", url: "https://hometax.go.kr/websquare/websquare.html?w2xPath=/ui/pp/index_pp.xml&menuCd=index3" },
      { name: "법원 (가족관계증명)", sub: "전자가족관계등록시스템", url: "https://efamily.scourt.go.kr/index.jsp" }
    ],
    "모집종사자": [
      { name: "손해보험협회", sub: "isi.knia.or.kr", url: "https://isi.knia.or.kr/index.do" },
      { name: "생명보험협회", sub: "fp.insure.or.kr", url: "https://fp.insure.or.kr/" },
      { name: "대리점협회 상품비교", sub: "pcs.iaa.or.kr", url: "https://pcs.iaa.or.kr/comm/login.do" },
      { name: "보험연수원", sub: "in.or.kr", url: "https://www.in.or.kr" }
    ],
    "통계 활용 세일즈": [
      { name: "보험학교 통계실", sub: "xn--9d0bp01aknsroa.com/stats", url: "https://xn--9d0bp01aknsroa.com/stats" }
    ]
  };

  var CATS = [
    { name: "보험계산기", note: "실손·보험나이·BMI — 입력하면 바로 계산됩니다." },
    { name: "금융계산기", note: "화폐가치·대출·예적금·연봉·세금·부가세 9종." },
    { name: "보험금청구·인수", note: "인수예외질환·수술분류표·상병코드는 전산에 데이터를 넣어 두어 인터넷 없이도 검색됩니다." },
    { name: "실손보험", note: "두 항목은 주소가 같습니다. 메인으로 쓸 이름을 골라 주세요." },
    { name: "자동차보험", note: "할인·할증과 과실비율은 같은 기능이 두 이름으로 있어 각각 표시했습니다." },
    { name: "화재보험" },
    { name: "온라인공문서" },
    { name: "모집종사자" },
    { name: "통계 활용 세일즈" },
    { name: "시험교재·모의고사", folders: ["general-insurance-textbook", "general-insurance-mock-exam", "life-insurance-textbook", "life-insurance-mock-exam", "variable-insurance-textbook", "variable-insurance-mock-exam"], note: "보험학교 자료실의 실제 교재·모의고사 PDF로 연결됩니다." },
    { name: "보험사 소식지", folders: ["bulletin/202612", "bulletin/202611", "bulletin/202610", "bulletin/202609", "bulletin/202608", "bulletin/202607", "bulletin/202606", "bulletin/202605"], note: "월별 보험사 소식지 PDF 목록입니다." }
  ];

  var folderMap = {};
  (D.folders || []).forEach(function (f) { folderMap[f.p] = f; });

  function tileHTML(t) {
    return '<button class="tile" type="button" data-tool="' + t.id + '">' +
      '<span class="ic' + (t.gold ? " gold" : "") + '">' + esc(t.ic) + "</span>" +
      '<span class="tx"><span class="t1">' + esc(t.name) + '</span><span class="t2">' + esc(t.sub || "") + "</span></span>" +
      (t.badge ? '<span class="badge">' + esc(t.badge) + "</span>" : '<span class="go">›</span>') + "</button>";
  }
  function linkTileHTML(l) {
    return '<a class="tile" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
      '<span class="ic">↗</span>' +
      '<span class="tx"><span class="t1">' + esc(l.name) + '</span><span class="t2">' + esc(l.sub || "") + "</span></span>" +
      (l.badge ? '<span class="badge">' + esc(l.badge) + "</span>" : '<span class="go">↗</span>') + "</a>";
  }
  function folderTileHTML(prefix) {
    var f = folderMap[prefix];
    var n = f ? f.f.length : 0;
    return '<button class="tile" type="button" data-folder="' + esc(prefix) + '">' +
      '<span class="ic gold">▤</span>' +
      '<span class="tx"><span class="t1">' + esc(f ? f.l : prefix) + '</span><span class="t2">PDF ' + n + "개</span></span>" +
      '<span class="go">›</span></button>';
  }

  function renderToolsView() {
    var host = $("#toolCats");
    var html = "";
    CATS.forEach(function (cat) {
      var tools = TOOLS.filter(function (t) { return t.cat === cat.name; });
      var links = LINKS[cat.name] || [];
      var folders = cat.folders || [];
      if (!tools.length && !links.length && !folders.length) return;
      var count = tools.length + links.length + folders.length;
      html += '<section class="cat"><div class="cat-head"><h2>' + esc(cat.name) + "</h2><span>" + count + "개</span></div><div class=\"tiles\">";
      tools.forEach(function (t) { html += tileHTML(t); });
      links.forEach(function (l) { html += linkTileHTML(l); });
      folders.forEach(function (p) { if (folderMap[p]) html += folderTileHTML(p); });
      html += "</div>";
      if (cat.note) html += '<p class="cat-note">' + esc(cat.note) + "</p>";
      html += "</section>";
    });
    host.innerHTML = html;
  }
  renderToolsView();

  $("#toolCats").addEventListener("click", function (e) {
    var t = e.target.closest("[data-tool]");
    if (t) { openTool(t.getAttribute("data-tool")); return; }
    var f = e.target.closest("[data-folder]");
    if (f) openFolder(f.getAttribute("data-folder"));
  });
  $$("[data-tool]").forEach(function (b) {
    if (b.closest("#toolCats")) return;
    b.addEventListener("click", function () { openTool(b.getAttribute("data-tool")); });
  });

  /* ═══════════════ 도구 모달 ═══════════════ */
  var toolOverlay = $("#toolOverlay"), toolBody = $("#toolBody"), toolTitle = $("#toolTitle");

  function openTool(id) {
    var t = null;
    for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) t = TOOLS[i];
    if (!t) {
      t = TOOLS.filter(function (x) { return x.id === "insage"; })[0];
    }
    toolTitle.textContent = t.name;
    var res = t.render();
    toolBody.innerHTML = res.html;
    toolOverlay.scrollTop = 0;
    openOverlay(toolOverlay);
    if (res.init) res.init(toolBody);
  }

  /* ═══════════════ 폴더(교재·소식지) ═══════════════ */
  var folderOverlay = $("#folderOverlay"), folderBody = $("#folderBody"), folderTitle = $("#folderTitle");
  function openFolder(prefix) {
    var f = folderMap[prefix];
    folderTitle.textContent = f ? f.l : prefix;
    if (!f || !f.f.length) {
      folderBody.innerHTML = '<p class="soft-note">이 폴더에 공개된 파일이 없습니다.</p>';
    } else {
      folderBody.innerHTML = '<p class="soft-note">파일을 누르면 새 창에서 열립니다. (PDF)</p><div class="res-list" style="max-height:none">' +
        f.f.map(function (x) {
          var size = x[2] ? (x[2] / 1048576).toFixed(1) + "MB" : "";
          return '<a class="rowline" href="' + esc(x[1]) + '" target="_blank" rel="noopener">' +
            '<span class="nm2" style="flex:1;word-break:break-all">' + esc(x[0]) + "</span>" +
            '<span class="sub2">' + esc(size) + "</span></a>";
        }).join("") + "</div>";
    }
    openOverlay(folderOverlay);
  }

  /* ═══════════════ 계산 공통 ═══════════════ */
  var TAX = [
    [14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000]
  ];
  function incomeTax(base) {
    if (base <= 0) return 0;
    for (var i = 0; i < TAX.length; i++) {
      if (base <= TAX[i][0]) return Math.max(0, base * TAX[i][1] - TAX[i][2]);
    }
    return 0;
  }
  function workDeduction(total) {
    if (total <= 5000000) return total * 0.7;
    if (total <= 15000000) return 3500000 + (total - 5000000) * 0.5;
    if (total <= 45000000) return 8500000 + (total - 15000000) * 0.15;
    if (total <= 100000000) return 13000000 + (total - 45000000) * 0.05;
    return 15500000 + (total - 100000000) * 0.02;
  }
  function workTaxCredit(calcTax, total) {
    var c = calcTax <= 1300000 ? calcTax * 0.55 : 1300000 * 0.55 + (calcTax - 1300000) * 0.3;
    var cap = total <= 33000000 ? 740000 : total <= 70000000 ? 660000 : total <= 120000000 ? 500000 : 200000;
    return Math.min(c, cap);
  }
  var PENSION_RATE = 0.045, HEALTH_RATE = 0.03545, CARE_RATE = 0.1295, EMPLOY_RATE = 0.009, PENSION_CAP = 6170000;

  function bind(sel, fn) {
    var el = $(sel);
    if (el) { el.addEventListener("input", fn); el.addEventListener("change", fn); }
  }
  function outHTML(id, v) { var el = $(id); if (el) el.innerHTML = v; }

  /* ═══════════════ 1. 실손보험금 ═══════════════ */
  function toolSilbi() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>실손 세대</span><select id="sbGen">' +
        '<option value="1">1세대 (2009.9 이전)</option><option value="2">2세대 (2009.10~2017.3)</option>' +
        '<option value="3">3세대 (2017.4~2021.6)</option><option value="4" selected>4세대 (2021.7~2026.4)</option>' +
        '<option value="5">5세대 (2026.5~)</option></select></div>' +
        '<div class="fld"><span>진료 구분</span><select id="sbType"><option value="in">입원</option><option value="out" selected>통원</option></select></div>' +
        '<div class="fld"><span>병원 종류</span><select id="sbHosp"><option value="clinic" selected>의원·병원</option><option value="general">상급·종합병원</option></select></div>' +
        '<div class="fld"><span>급여 본인부담금(원)</span><input id="sbPay" type="number" inputmode="numeric" value="200000"></div>' +
        '<div class="fld"><span>비급여 금액(원)</span><input id="sbNon" type="number" inputmode="numeric" value="100000"></div>' +
        '<div class="fld" id="sbRateWrap"><span>3세대 급여 자기부담률</span><select id="sbRate"><option value="10">10%형</option><option value="20" selected>20%형</option></select></div>' +
        '<div class="fld" id="sbGinWrap" hidden><span>건강보험 본인부담률(%)</span><input id="sbGin" type="number" inputmode="decimal" value="30"></div>' +
        '<div class="fld" id="sbKindWrap" hidden><span>5세대 비급여 구분</span><select id="sbKind"><option value="severe" selected>중증(산정특례)</option><option value="mild">비중증</option></select></div>' +
        '<div class="fld" id="sbManualWrap" hidden><span>1·2세대 자기부담률(%)</span><input id="sbManual" type="number" inputmode="decimal" value="0"></div>' +
        "</div>" +
        '<div class="res-box" id="sbOut"></div>' +
        '<p class="hint">표준약관·금융위 보도자료(3·4세대 2021, 4·5세대 2026) 기준 간편 계산입니다. 1·2세대는 가입 약관의 자기부담률·공제금액을 직접 입력하세요. 급여 입원 자기부담금은 연 200만원 한도(4·5세대)가 있어 실제 지급액은 달라질 수 있습니다.</p>',
      init: function () {
        function calc() {
          var gen = $("#sbGen").value, type = $("#sbType").value, hosp = $("#sbHosp").value;
          var pay = Math.max(0, num($("#sbPay"))), non = Math.max(0, num($("#sbNon")));
          var minDed = hosp === "general" ? 20000 : 10000;
          var gin = gen === "5" ? Math.max(0, num($("#sbGin"))) / 100 : 0.2;
          var kind = $("#sbKind").value;
          var payDed = 0, nonDed = 0, payGet = 0, nonGet = 0, cap = 0, notes = [];

          if (gen === "1" || gen === "2") {
            var r = Math.max(0, Math.min(100, num($("#sbManual")))) / 100;
            payDed = pay * r; nonDed = non * r;
            payGet = pay - payDed; nonGet = non - nonDed;
            notes.push("자기부담률 " + (r * 100) + "% 적용 · 1·2세대는 약관마다 공제 구조가 달라 직접 입력이 필요합니다.");
          } else if (gen === "3") {
            var r3 = Number($("#sbRate").value) / 100;
            payDed = type === "in" ? pay * r3 : Math.max(pay * r3, minDed);
            nonDed = non * 0.2;
            payGet = Math.max(0, pay - payDed);
            nonGet = Math.max(0, non - nonDed);
            notes.push("급여 " + (r3 * 100) + "% · 비급여 20%(특약 30%) 기준. 통원 한도는 가입 약관을 확인하세요.");
          } else if (gen === "4") {
            cap = type === "out" ? 200000 : 0;
            if (type === "in") {
              payGet = pay * 0.8; nonGet = non * 0.7;
              payDed = pay * 0.2; nonDed = non * 0.3;
            } else {
              payDed = Math.max(pay * 0.2, minDed); payGet = Math.min(Math.max(0, pay - payDed), cap);
              nonDed = Math.max(non * 0.3, 30000); nonGet = Math.min(Math.max(0, non - nonDed), cap);
            }
            notes.push("급여 20% · 비급여 30%(통원 최소 3만원) · 통원 회당 20만원 한도.");
          } else {
            cap = type === "out" ? 200000 : 0;
            if (type === "in") {
              payGet = pay * 0.8; payDed = pay * 0.2;
              if (kind === "severe") { nonGet = non * 0.7; nonDed = non * 0.3; }
              else { nonGet = non * 0.5; nonDed = non * 0.5; }
            } else {
              payDed = Math.max(pay * gin, pay * 0.2, minDed); payGet = Math.min(Math.max(0, pay - payDed), cap);
              if (kind === "severe") { nonDed = Math.max(non * 0.3, 30000); }
              else { nonDed = Math.max(non * 0.5, 50000); }
              nonGet = Math.min(Math.max(0, non - nonDed), cap);
            }
            notes.push("급여 20%(통원은 건보 본인부담률·20%·최소공제 중 큰 금액) · " + (kind === "severe" ? "중증 비급여 30%" : "비중증 비급여 50%") + " · 통원 회당 20만원 한도.");
          }

          var total = payGet + nonGet;
          var rows = '';
          if (pay > 0) rows += "<tr><td>급여</td><td>" + won(pay) + "</td><td>" + won(payDed) + "</td><td><b>" + won(payGet) + "</b></td></tr>";
          if (non > 0) rows += "<tr><td>비급여</td><td>" + won(non) + "</td><td>" + won(nonDed) + "</td><td><b>" + won(nonGet) + "</b></td></tr>";

          outHTML("#sbOut",
            '<div class="res-big">예상 지급액 <em>' + won(total) + '</em></div>' +
            '<div class="res-line">' + esc(gen) + "세대 · " + (type === "in" ? "입원" : "통원") + " · 자기부담 합계 " + won(payDed + nonDed) + "</div>" +
            '<table class="res-tbl"><thead><tr><th>구분</th><th>청구금액</th><th>공제</th><th>지급</th></tr></thead><tbody>' + rows + "</tbody></table>" +
            '<p class="res-line">' + notes.join(" ") + "</p>");
        }
        ["#sbGen", "#sbType", "#sbHosp", "#sbPay", "#sbNon", "#sbRate", "#sbGin", "#sbKind", "#sbManual"].forEach(function (s) { bind(s, calc); });
        $("#sbGen").addEventListener("change", function () {
          var g = $("#sbGen").value;
          $("#sbRateWrap").hidden = g !== "3";
          $("#sbGinWrap").hidden = !(g === "5" && $("#sbType").value === "out");
          $("#sbKindWrap").hidden = g !== "5";
          $("#sbManualWrap").hidden = !(g === "1" || g === "2");
          calc();
        });
        $("#sbType").addEventListener("change", function () {
          $("#sbGinWrap").hidden = !($("#sbGen").value === "5" && $("#sbType").value === "out");
          calc();
        });
        $("#sbRateWrap").hidden = true;
        $("#sbManualWrap").hidden = true;
        calc();
      }
    };
  }

  /* ═══════════════ 2. 보험나이 ═══════════════ */
  function insAgeOf(birth, base) {
    var age = base.getFullYear() - birth.getFullYear();
    var passed = base.getMonth() > birth.getMonth() || (base.getMonth() === birth.getMonth() && base.getDate() >= birth.getDate());
    if (!passed) age -= 1;
    var last = new Date(base.getFullYear(), birth.getMonth(), birth.getDate());
    if (last > base) last.setFullYear(last.getFullYear() - 1);
    var six = new Date(last.getFullYear(), last.getMonth() + 6, last.getDate());
    if (six.getMonth() !== (last.getMonth() + 6) % 12) six.setDate(0);
    return { age: age, insAge: age + (base >= six ? 1 : 0), six: six };
  }
  function toolInsAge() {
    var iso = function (d) { return d.toISOString().slice(0, 10); };
    var today = new Date();
    var todayStr = iso(new Date(today.getTime() - today.getTimezoneOffset() * 60000));
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>생년월일</span><input id="iaBirth" type="date" value="1980-12-16"></div>' +
        '<div class="fld"><span>기준일</span><input id="iaBase" type="date" value="' + todayStr + '"></div>' +
        "</div>" +
        '<div class="res-box" id="iaOut"></div>' +
        '<p class="hint">보험나이는 만 나이에서 마지막 생일이 6개월 지나면 1세를 더합니다. 상령일(보험나이 +1 되는 날)도 함께 보여 줍니다.</p>',
      init: function () {
        function calc() {
          var b = $("#iaBirth").value, baseStr = $("#iaBase").value;
          if (!b || !baseStr) { outHTML("#iaOut", '<div class="res-line">생년월일과 기준일을 입력해 주세요.</div>'); return; }
          var birth = new Date(b + "T00:00:00"), base = new Date(baseStr + "T00:00:00");
          if (birth > base) { outHTML("#iaOut", '<div class="res-line">생년월일이 기준일보다 늦습니다.</div>'); return; }
          var r = insAgeOf(birth, base);
          var y = r.six.getFullYear(), m = r.six.getMonth() + 1, d = r.six.getDate();
          outHTML("#iaOut",
            '<div class="res-big">보험나이 <em>' + r.insAge + "세</em></div>" +
            '<div class="res-line">만 나이 ' + r.age + "세 · 기준일 " + baseStr + "</div>" +
            '<div class="res-line">상령일(보험나이 +1): ' + y + "년 " + m + "월 " + d + "일</div>");
        }
        bind("#iaBirth", calc); bind("#iaBase", calc); calc();
      }
    };
  }

  /* ═══════════════ 3. BMI ═══════════════ */
  function toolBmi() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>키(cm)</span><input id="bmH" type="number" inputmode="decimal" value="170"></div>' +
        '<div class="fld"><span>몸무게(kg)</span><input id="bmW" type="number" inputmode="decimal" value="70"></div>' +
        "</div>" +
        '<div class="res-box" id="bmOut"></div>' +
        '<p class="hint">대한비만학회 기준: 18.5 미만 저체중 · 18.5~22.9 정상 · 23~24.9 과체중 · 25~29.9 비만 1단계 · 30~34.9 비만 2단계 · 35 이상 고도비만.</p>',
      init: function () {
        function calc() {
          var h = num($("#bmH")) / 100, w = num($("#bmW"));
          if (h <= 0 || w <= 0) { outHTML("#bmOut", '<div class="res-line">키와 몸무게를 입력해 주세요.</div>'); return; }
          var bmi = w / (h * h);
          var label = bmi < 18.5 ? "저체중" : bmi < 23 ? "정상" : bmi < 25 ? "과체중" : bmi < 30 ? "비만 1단계" : bmi < 35 ? "비만 2단계" : "고도비만";
          var lo = 18.5 * h * h, hi = 22.9 * h * h;
          outHTML("#bmOut",
            '<div class="res-big">BMI <em>' + bmi.toFixed(1) + "</em> · " + label + "</div>" +
            '<div class="res-line">정상 범위 체중: ' + lo.toFixed(1) + "kg ~ " + hi.toFixed(1) + "kg</div>");
        }
        bind("#bmH", calc); bind("#bmW", calc); calc();
      }
    };
  }

  /* ═══════════════ 4. 화폐가치 ═══════════════ */
  function toolMoney() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>금액(만원)</span><input id="mvA" type="number" inputmode="numeric" value="10000"></div>' +
        '<div class="fld"><span>물가상승률(연 %)</span><input id="mvR" type="number" inputmode="decimal" value="3"></div>' +
        '<div class="fld"><span>기간(년)</span><input id="mvY" type="number" inputmode="numeric" value="10"></div>' +
        "</div>" +
        '<div class="res-box" id="mvOut"></div>' +
        '<p class="hint">같은 금액의 미래 구매력과, 지금과 같은 구매력을 유지하는 데 필요한 미래 금액을 함께 계산합니다.</p>',
      init: function () {
        function calc() {
          var a = num($("#mvA")) * 10000, r = num($("#mvR")) / 100, y = num($("#mvY"));
          var f = Math.pow(1 + r, y);
          outHTML("#mvOut",
            '<div class="res-big">지금 ' + man(a) + " → " + y + "년 뒤</div>" +
            '<div class="res-line">같은 돈의 구매력: <b>' + man(a / f) + "</b> (현재가치)</div>" +
            '<div class="res-line">같은 구매력을 유지하려면: <b>' + man(a * f) + "</b> 필요</div>" +
            '<div class="res-line">물가 ' + (r * 100) + "% 기준 · " + y + "년 누적 상승률 " + ((f - 1) * 100).toFixed(1) + "%</div>");
        }
        bind("#mvA", calc); bind("#mvR", calc); bind("#mvY", calc); calc();
      }
    };
  }

  /* ═══════════════ 5. 대출 이자 ═══════════════ */
  function toolLoan() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>대출금(만원)</span><input id="lnP" type="number" inputmode="numeric" value="30000"></div>' +
        '<div class="fld"><span>연 이자율(%)</span><input id="lnR" type="number" inputmode="decimal" value="4.5"></div>' +
        '<div class="fld"><span>기간(개월)</span><input id="lnM" type="number" inputmode="numeric" value="120"></div>' +
        '<div class="fld"><span>상환 방식</span><select id="lnT">' +
        '<option value="eq" selected>원리금균등</option><option value="prin">원금균등</option><option value="bullet">만기일시</option></select></div>' +
        "</div>" +
        '<div class="res-box" id="lnOut"></div>' +
        '<p class="hint">거치기간·중도상환·금리변동은 반영하지 않은 단순 계산입니다.</p>',
      init: function () {
        function calc() {
          var P = num($("#lnP")) * 10000, r = num($("#lnR")) / 100 / 12, n = Math.round(num($("#lnM"))), t = $("#lnT").value;
          if (P <= 0 || n <= 0) { outHTML("#lnOut", '<div class="res-line">금액과 기간을 입력해 주세요.</div>'); return; }
          var first = 0, total = 0, msg = "";
          if (t === "eq") {
            first = r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n));
            total = first * n;
            msg = "매월 같은 금액(" + man(first) + ")을 " + n + "회 납입";
          } else if (t === "prin") {
            first = P / n + P * r;
            total = P + P * r * (n + 1) / 2;
            msg = "첫 달 " + man(first) + " → 매월 원금 " + man(P / n) + "씩 줄어듦";
          } else {
            first = P * r;
            total = P + P * r * n;
            msg = "매월 이자 " + man(first) + " 납입, 만기에 원금 " + man(P);
          }
          outHTML("#lnOut",
            '<div class="res-big">총 이자 <em>' + man(total - P) + "</em></div>" +
            '<div class="res-line">총 상환액 ' + man(total) + " · " + msg + "</div>" +
            '<div class="res-line">원금 ' + man(P) + " · 연 " + num($("#lnR")) + "% · " + n + "개월</div>");
        }
        ["#lnP", "#lnR", "#lnM", "#lnT"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }

  /* ═══════════════ 6. 예/적금 ═══════════════ */
  function toolSaving() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>상품 종류</span><select id="svT"><option value="dep" selected>예금(목돈)</option><option value="ins">적금(매월)</option></select></div>' +
        '<div class="fld"><span id="svAlabel">예치금(만원)</span><input id="svA" type="number" inputmode="numeric" value="1000"></div>' +
        '<div class="fld"><span>연 이자율(%)</span><input id="svR" type="number" inputmode="decimal" value="3.5"></div>' +
        '<div class="fld"><span>기간(개월)</span><input id="svM" type="number" inputmode="numeric" value="12"></div>' +
        '<div class="fld"><span>이자 과세</span><select id="svTax"><option value="15.4" selected>일반 15.4%</option><option value="9.9">세금우대 9.9%</option><option value="0">비과세 0%</option></select></div>' +
        "</div>" +
        '<div class="res-box" id="svOut"></div>' +
        '<p class="hint">단리 기준입니다. 예금은 예치금, 적금은 매월 납입액으로 계산합니다.</p>',
      init: function () {
        var t = $("#svT");
        function label() { $("#svAlabel").textContent = t.value === "dep" ? "예치금(만원)" : "월 납입액(만원)"; }
        function calc() {
          var kind = t.value, a = num($("#svA")) * 10000, r = num($("#svR")) / 100, n = Math.round(num($("#svM")));
          var taxRate = num($("#svTax")) / 100;
          if (a <= 0 || n <= 0) { outHTML("#svOut", '<div class="res-line">금액과 기간을 입력해 주세요.</div>'); return; }
          var interest = kind === "dep" ? a * r * n / 12 : a * r / 12 * (n * (n + 1) / 2);
          var tax = interest * taxRate;
          var principal = kind === "dep" ? a : a * n;
          outHTML("#svOut",
            '<div class="res-big">세후 이자 <em>' + won(interest - tax) + "</em></div>" +
            '<div class="res-line">세전 이자 ' + won(interest) + " · 세금 " + won(tax) + "</div>" +
            '<div class="res-line">원금 합계 ' + man(principal) + " · 만기 수령액 <b>" + won(principal + interest - tax) + "</b></div>");
        }
        t.addEventListener("change", function () { label(); calc(); });
        ["#svA", "#svR", "#svM", "#svTax"].forEach(function (s) { bind(s, calc); });
        label(); calc();
      }
    };
  }

  /* ═══════════════ 7. 연봉 실수령액 ═══════════════ */
  function salaryCalc(annual, dependents, children) {
    var month = annual / 12;
    var pension = Math.min(month, PENSION_CAP) * PENSION_RATE;
    var health = month * HEALTH_RATE;
    var care = health * CARE_RATE;
    var employ = month * EMPLOY_RATE;
    var insMonthly = pension + health + care + employ;

    var personal = 1500000 * (1 + Math.max(0, dependents));
    var pensionYear = pension * 12;
    var base = Math.max(0, annual - workDeduction(annual) - personal - pensionYear);
    var calcTax = incomeTax(base);
    var credit = workTaxCredit(calcTax, annual);
    var decided = Math.max(0, calcTax - credit - 130000);
    var local = decided * 0.1;
    return {
      month: month, pension: pension, health: health, care: care, employ: employ,
      insMonthly: insMonthly, base: base, calcTax: calcTax, credit: credit,
      decided: decided, local: local,
      monthlyTax: (decided + local) / 12,
      netMonthly: month - insMonthly - (decided + local) / 12,
      netYear: annual - insMonthly * 12 - decided - local
    };
  }

  function toolSalary() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>연봉(만원)</span><input id="slA" type="number" inputmode="numeric" value="5000"></div>' +
        '<div class="fld"><span>부양가족 수 (본인 제외)</span><input id="slD" type="number" inputmode="numeric" value="1"></div>' +
        '<div class="fld"><span>20세 이하 자녀 수</span><input id="slC" type="number" inputmode="numeric" value="0"></div>' +
        "</div>" +
        '<div class="res-box" id="slOut"></div>' +
        '<p class="hint">2025년 요율 기준 간편 계산입니다(국민연금 4.5%·건강보험 3.545%·장기요양 12.95%·고용보험 0.9%). 부양가족은 1인당 150만원 공제로 계산하며, 연말정산 결과와 다를 수 있습니다.</p>',
      init: function () {
        function calc() {
          var annual = num($("#slA")) * 10000;
          if (annual <= 0) { outHTML("#slOut", '<div class="res-line">연봉을 입력해 주세요.</div>'); return; }
          var r = salaryCalc(annual, Math.max(0, num($("#slD"))), Math.max(0, num($("#slC"))));
          outHTML("#slOut",
            '<div class="res-big">월 실수령 <em>' + won(r.netMonthly) + "</em></div>" +
            '<div class="res-line">월 급여 ' + won(r.month) + " · 공제 " + won(r.insMonthly + r.monthlyTax) + " (4대보험 " + won(r.insMonthly) + " + 세금 " + won(r.monthlyTax) + ")</div>" +
            '<table class="res-tbl"><tbody>' +
            "<tr><td>국민연금</td><td>" + won(r.pension) + "</td><td>건강보험</td><td>" + won(r.health) + "</td></tr>" +
            "<tr><td>장기요양</td><td>" + won(r.care) + "</td><td>고용보험</td><td>" + won(r.employ) + "</td></tr>" +
            "<tr><td>소득세</td><td>" + won(r.decided / 12) + "</td><td>지방소득세</td><td>" + won(r.local / 12) + "</td></tr>" +
            "</tbody></table>" +
            '<div class="res-line">연 실수령 약 <b>' + man(r.netYear) + "</b> · 과세표준 " + man(r.base) + "</div>");
        }
        ["#slA", "#slD", "#slC"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }

  /* ═══════════════ 8. 간편 근로소득세 ═══════════════ */
  function toolEarned() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>총급여(만원)</span><input id="erA" type="number" inputmode="numeric" value="5000"></div>' +
        '<div class="fld"><span>부양가족 수 (본인 제외)</span><input id="erD" type="number" inputmode="numeric" value="1"></div>' +
        "</div>" +
        '<div class="res-box" id="erOut"></div>' +
        '<p class="hint">근로소득공제·인적공제·표준세액공제·근로소득세액공제만 반영한 간편 계산입니다. 연금보험료 공제와 그 밖의 소득공제·세액공제는 빠져 있습니다.</p>',
      init: function () {
        function calc() {
          var total = num($("#erA")) * 10000;
          var dependents = Math.max(0, num($("#erD")));
          if (total <= 0) { outHTML("#erOut", '<div class="res-line">총급여를 입력해 주세요.</div>'); return; }
          var wd = workDeduction(total);
          var personal = 1500000 * (1 + dependents);
          var base = Math.max(0, total - wd - personal);
          var calcTax = incomeTax(base);
          var credit = workTaxCredit(calcTax, total);
          var decided = Math.max(0, calcTax - credit - 130000);
          var local = decided * 0.1;
          outHTML("#erOut",
            '<div class="res-big">결정세액 <em>' + won(decided) + "</em> <span style=\"font-size:13px;color:var(--muted)\">+ 지방소득세 " + won(local) + "</span></div>" +
            '<table class="res-tbl"><tbody>' +
            "<tr><td>총급여</td><td>" + man(total) + "</td></tr>" +
            "<tr><td>근로소득공제</td><td>" + man(wd) + "</td></tr>" +
            "<tr><td>인적공제</td><td>" + man(personal) + "</td></tr>" +
            "<tr><td>과세표준</td><td>" + man(base) + "</td></tr>" +
            "<tr><td>산출세액</td><td>" + won(calcTax) + "</td></tr>" +
            "<tr><td>근로소득세액공제</td><td>- " + won(credit) + "</td></tr>" +
            "<tr><td>표준세액공제</td><td>- " + won(130000) + "</td></tr>" +
            "<tr><td>지방소득세(10%)</td><td>" + won(local) + "</td></tr>" +
            "</tbody></table>" +
            '<div class="res-line">월 원천징수 약 ' + won((decided + local) / 12) + "</div>");
        }
        ["#erA", "#erD"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }

  /* ═══════════════ 9. 간편 종합소득세 ═══════════════ */
  function toolComp() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>소득 종류</span><select id="cpT">' +
        '<option value="biz" selected>사업소득</option><option value="etc">기타소득</option><option value="fin">이자·배당소득</option></select></div>' +
        '<div class="fld"><span>수입금액(만원)</span><input id="cpA" type="number" inputmode="numeric" value="8000"></div>' +
        '<div class="fld"><span>필요경비율(%)</span><input id="cpR" type="number" inputmode="decimal" value="40"></div>' +
        '<div class="fld"><span>부양가족 수 (본인 제외)</span><input id="cpD" type="number" inputmode="numeric" value="1"></div>' +
        "</div>" +
        '<div class="res-box" id="cpOut"></div>' +
        '<p class="hint">기타소득은 필요경비 60%(한도 300만원)를, 이자·배당은 필요경비 없이 입력한 경비율을 적용합니다. 분리과세·원천징수된 세금은 반영하지 않습니다.</p>',
      init: function () {
        function calc() {
          var income = num($("#cpA")) * 10000;
          var rate = Math.max(0, Math.min(100, num($("#cpR")))) / 100;
          var dependents = Math.max(0, num($("#cpD")));
          var kind = $("#cpT").value;
          var adjusted;
          if (kind === "etc") adjusted = Math.max(0, income - Math.min(income * 0.6, 3000000));
          else adjusted = Math.max(0, income * (1 - rate));
          var base = Math.max(0, adjusted - 1500000 * (1 + dependents));
          var tax = incomeTax(base);
          var local = tax * 0.1;
          outHTML("#cpOut",
            '<div class="res-big">종합소득세 <em>' + won(tax) + "</em> <span style=\"font-size:13px;color:var(--muted)\">+ 지방소득세 " + won(local) + "</span></div>" +
            '<table class="res-tbl"><tbody>' +
            "<tr><td>수입금액</td><td>" + man(income) + "</td></tr>" +
            "<tr><td>소득금액</td><td>" + man(adjusted) + "</td></tr>" +
            "<tr><td>과세표준</td><td>" + man(base) + "</td></tr>" +
            "<tr><td>산출세액</td><td>" + won(tax) + "</td></tr>" +
            "<tr><td>지방소득세</td><td>" + won(local) + "</td></tr>" +
            "</tbody></table>" +
            '<div class="res-line">합계 납부 약 <b>' + won(tax + local) + "</b></div>");
        }
        ["#cpT", "#cpA", "#cpR", "#cpD"].forEach(function (s) { bind(s, calc); });
        $("#cpT").addEventListener("change", function () {
          var k = $("#cpT").value;
          $("#cpR").value = k === "etc" ? 60 : k === "fin" ? 0 : 40;
          calc();
        });
        calc();
      }
    };
  }

  /* ═══════════════ 10. 간편 상속세 ═══════════════ */
  function toolInherit() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>상속재산(만원)</span><input id="ihA" type="number" inputmode="numeric" value="150000"></div>' +
        '<div class="fld"><span>채무·공과금(만원)</span><input id="ihD" type="number" inputmode="numeric" value="0"></div>' +
        '<div class="fld"><span>장례비용(만원)</span><input id="ihF" type="number" inputmode="numeric" value="1000"></div>' +
        '<div class="fld"><span>자녀 수</span><input id="ihC" type="number" inputmode="numeric" value="2"></div>' +
        '<div class="fld"><span>배우자</span><select id="ihS"><option value="1" selected>있음</option><option value="0">없음</option></select></div>' +
        '<div class="fld"><span>자녀 1인당 공제(만원)</span><input id="ihCD" type="number" inputmode="numeric" value="5000"></div>' +
        "</div>" +
        '<div class="res-box" id="ihOut"></div>' +
        '<p class="hint">현행 유산세 방식의 간편 계산입니다. 배우자 공제는 법정상속분(배우자 1.5 : 자녀 1) 상당액으로 5억~30억 범위, 기초공제 2억 + 자녀공제와 일괄공제 5억 중 큰 금액을 적용합니다. 신고세액공제 3% 반영. 세법 개정 시 달라질 수 있습니다.</p>',
      init: function () {
        function calc() {
          var estate = num($("#ihA")) * 10000, debt = num($("#ihD")) * 10000;
          var funeral = Math.min(num($("#ihF")) * 10000, 10000000);
          var children = Math.max(0, num($("#ihC")));
          var hasSpouse = $("#ihS").value === "1";
          var childDed = Math.max(0, num($("#ihCD"))) * 10000;
          if (estate <= 0) { outHTML("#ihOut", '<div class="res-line">상속재산을 입력해 주세요.</div>'); return; }

          var taxableEstate = Math.max(0, estate - debt - funeral);
          var share = children > 0 ? 1.5 / (1.5 + children) : 1;
          var spouseDed = 0;
          if (hasSpouse) {
            spouseDed = Math.min(3000000000, Math.max(500000000, estate * share));
            spouseDed = Math.min(spouseDed, taxableEstate);
          }
          var basic = 200000000 + childDed * children;
          var lump = 500000000;
          var personalDed = Math.max(basic, lump);
          var base = Math.max(0, taxableEstate - spouseDed - personalDed);
          var tax = incomeTaxInherit(base);
          var reportCredit = tax * 0.03;
          var finalTax = tax - reportCredit;
          outHTML("#ihOut",
            '<div class="res-big">예상 상속세 <em>' + man(finalTax) + "</em></div>" +
            '<table class="res-tbl"><tbody>' +
            "<tr><td>과세가액</td><td>" + man(taxableEstate) + "</td></tr>" +
            "<tr><td>배우자 공제</td><td>" + man(spouseDed) + "</td></tr>" +
            "<tr><td>기초+인적 / 일괄공제</td><td>" + man(personalDed) + "</td></tr>" +
            "<tr><td>과세표준</td><td>" + man(base) + "</td></tr>" +
            "<tr><td>산출세액</td><td>" + won(tax) + "</td></tr>" +
            "<tr><td>신고세액공제(3%)</td><td>- " + won(reportCredit) + "</td></tr>" +
            "</tbody></table>" +
            '<div class="res-line">배우자 법정상속분 ' + (share * 100).toFixed(1) + "% 기준 · 자녀공제 " + man(childDed) + "×" + children + "명</div>");
        }
        ["#ihA", "#ihD", "#ihF", "#ihC", "#ihS", "#ihCD"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }
  function incomeTaxInherit(base) {
    var T = [[100000000, 0.10, 0], [500000000, 0.20, 10000000], [1000000000, 0.30, 60000000],
      [3000000000, 0.40, 160000000], [Infinity, 0.50, 460000000]];
    if (base <= 0) return 0;
    for (var i = 0; i < T.length; i++) if (base <= T[i][0]) return Math.max(0, base * T[i][1] - T[i][2]);
    return 0;
  }

  /* ═══════════════ 11. 카드/현금 소득공제 ═══════════════ */
  function toolCard() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>총급여(만원)</span><input id="cdS" type="number" inputmode="numeric" value="5000"></div>' +
        '<div class="fld"><span>카드 사용액(만원)</span><input id="cdC" type="number" inputmode="numeric" value="2000"></div>' +
        '<div class="fld"><span>현금영수증(만원)</span><input id="cdH" type="number" inputmode="numeric" value="300"></div>' +
        '<div class="fld"><span>전통시장 사용액(만원)</span><input id="cdT" type="number" inputmode="numeric" value="0"></div>' +
        '<div class="fld"><span>대중교통 사용액(만원)</span><input id="cdP" type="number" inputmode="numeric" value="0"></div>' +
        "</div>" +
        '<div class="res-box" id="cdOut"></div>' +
        '<p class="hint">총급여 25% 초과분에 대해 카드 15%·현금 30%를 공제하고, 기본한도(3,000/2,500/2,000만원)를 적용합니다. 전통시장 40%(100만원)·대중교통 40%(100만원, 총급여 7천만원 이하) 추가한도 포함 간편 계산입니다.</p>',
      init: function () {
        function calc() {
          var salary = num($("#cdS")) * 10000;
          var card = num($("#cdC")) * 10000, cash = num($("#cdH")) * 10000;
          var trad = num($("#cdT")) * 10000, transit = num($("#cdP")) * 10000;
          if (salary <= 0) { outHTML("#cdOut", '<div class="res-line">총급여를 입력해 주세요.</div>'); return; }
          var threshold = salary * 0.25;
          var over = Math.max(0, card + cash - threshold);
          var cardOver = Math.min(card, over);
          var cashOver = Math.max(0, over - cardOver);
          var basic = cardOver * 0.15 + cashOver * 0.3;
          var cap = salary <= 70000000 ? 3000000 : salary <= 120000000 ? 2500000 : 2000000;
          var basicCapped = Math.min(basic, cap);
          var tradDed = Math.min(trad * 0.4, 1000000);
          var transitDed = salary <= 70000000 ? Math.min(transit * 0.4, 1000000) : 0;
          var total = basicCapped + tradDed + transitDed;
          outHTML("#cdOut",
            '<div class="res-big">소득공제 <em>' + man(total) + "</em></div>" +
            '<table class="res-tbl"><tbody>' +
            "<tr><td>공제 기준(총급여 25%)</td><td>" + man(threshold) + "</td></tr>" +
            "<tr><td>기본 공제</td><td>" + man(basicCapped) + " (한도 " + man(cap) + ")</td></tr>" +
            "<tr><td>전통시장 추가</td><td>" + man(tradDed) + "</td></tr>" +
            "<tr><td>대중교통 추가</td><td>" + man(transitDed) + "</td></tr>" +
            "</tbody></table>" +
            '<div class="res-line">공제액만큼 과세표준이 줄고, 세금은 소득구간 세율만큼 줄어듭니다.</div>');
        }
        ["#cdS", "#cdC", "#cdH", "#cdT", "#cdP"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }

  /* ═══════════════ 12. 부가세/공급가액 ═══════════════ */
  function toolVat() {
    return {
      html: '<div class="form-grid">' +
        '<div class="fld"><span>계산 방향</span><select id="vtM">' +
        '<option value="t2s" selected>합계금액 → 공급가액</option><option value="s2t">공급가액 → 합계금액</option></select></div>' +
        '<div class="fld"><span>금액(원)</span><input id="vtA" type="number" inputmode="numeric" value="1100000"></div>' +
        "</div>" +
        '<div class="res-box" id="vtOut"></div>' +
        '<p class="hint">부가가치세율 10% 기준입니다. 간이과세자·면세 항목은 다를 수 있습니다.</p>',
      init: function () {
        function calc() {
          var a = num($("#vtA")), mode = $("#vtM").value;
          if (a <= 0) { outHTML("#vtOut", '<div class="res-line">금액을 입력해 주세요.</div>'); return; }
          var supply, tax, total;
          if (mode === "t2s") { total = a; supply = a / 1.1; tax = total - supply; }
          else { supply = a; tax = a * 0.1; total = supply + tax; }
          outHTML("#vtOut",
            '<div class="res-big">부가세 <em>' + won(tax) + "</em></div>" +
            '<div class="res-line">공급가액 <b>' + won(supply) + "</b> · 합계금액 <b>" + won(total) + "</b></div>");
        }
        ["#vtM", "#vtA"].forEach(function (s) { bind(s, calc); });
        calc();
      }
    };
  }

  /* ═══════════════ 13. 인수예외질환 검색 ═══════════════ */
  var DIS_MAP = null;
  function disMap() {
    if (DIS_MAP) return DIS_MAP;
    DIS_MAP = {};
    (D.dis || []).forEach(function (r) { DIS_MAP[r[0]] = r[1]; });
    return DIS_MAP;
  }

  function toolDisease() {
    var insurers = D.insurers || [];
    return {
      html: '<div class="search-in"><input id="dsQ" type="search" placeholder="질환명을 입력하세요 (예: 갑상선, 고혈압)" autocomplete="off"></div>' +
        '<div class="form-grid" style="margin-top:10px"><div class="fld"><span>보험사</span><select id="dsI"><option value="">전체 보험사</option>' +
        insurers.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("") + "</select></div></div>" +
        '<div id="dsOut" class="res-list"></div>' +
        '<p class="hint">보험학교 아카이브의 유병자 인수예외질환 자료(25개 보험사 · 24,321건)를 전산에 넣었습니다. 인터넷 없이 검색되며, 실제 인수는 청약 심사 결과에 따릅니다.</p>',
      init: function () {
        var q = $("#dsQ"), ins = $("#dsI"), out = $("#dsOut");
        var timer = null;
        function render() {
          var query = String(q.value || "").replace(/\s/g, "");
          var filter = ins.value;
          if (!query) {
            out.innerHTML = '<p class="soft-note">질환명 일부만 입력해도 됩니다. 예: <b>갑상선</b>, <b>고혈압</b>, <b>디스크</b>, <b>암</b></p>';
            return;
          }
          var map = disMap(), names = D.disNames || [];
          var hits = [];
          for (var i = 0; i < names.length && hits.length < 25; i++) {
            if (names[i].replace(/\s/g, "").indexOf(query) > -1) hits.push(i);
          }
          if (!hits.length) { out.innerHTML = '<p class="soft-note">일치하는 질환이 없습니다. 다른 표현으로 검색해 보세요.</p>'; return; }
          var html = "";
          hits.forEach(function (idx) {
            var rows = (map[idx] || []).filter(function (r) { return !filter || D.insurers[r[0]] === filter; });
            var seen = {}, list = [];
            rows.forEach(function (r) {
              var key = [r[0], r[1], r[2], r[3], r[4]].join("|");
              if (seen[key]) return;
              seen[key] = 1; list.push(r);
            });
            var shown = list.slice(0, 30);
            html += '<div class="res-card"><h5>' + esc(names[idx]) + '<span>' + list.length + '건</span></h5>' +
              shown.map(function (r) {
                var rm = D.remarks[r[4]];
                if (rm === "-") rm = "";
                return '<div class="r-item"><div class="r-head"><b>' + esc(D.insurers[r[0]]) + '</b></div>' +
                  '<div class="r-chips">' +
                  '<span><i>최소 경과</i>' + esc(D.elapsed[r[1]] || "-") + '</span>' +
                  '<span><i>치료기간</i>' + esc(D.period[r[2]] || "-") + '</span>' +
                  '<span><i>수술</i>' + esc(D.surgStatus[r[3]] || "-") + '</span>' +
                  '</div>' + (rm ? '<div class="r-note">' + esc(rm) + "</div>" : "") + "</div>";
              }).join("") +
              (list.length > shown.length ? '<p class="hint">외 ' + (list.length - shown.length) + "건은 보험사를 선택해 좁혀 보세요.</p>" : "") +
              "</div>";
          });
          out.innerHTML = html;
        }
        q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(render, 120); });
        ins.addEventListener("change", render);
        render();
      }
    };
  }

  /* ═══════════════ 14. 수술분류표 검색 ═══════════════ */
  function toolSurgery() {
    return {
      html: '<div class="search-in"><input id="sgQ" type="search" placeholder="수술명을 입력하세요 (예: 충수, 백내장, 도수)" autocomplete="off"></div>' +
        '<div class="res-list" id="sgOut"></div>' +
        '<p class="hint">보험학교 수술분류표 3,316건(1-3/1-5 · 1-7/1-8)을 전산에 넣었습니다. 수술명·별칭으로 검색됩니다.</p>',
      init: function () {
        var q = $("#sgQ"), out = $("#sgOut"), timer = null;
        function render() {
          var query = String(q.value || "").replace(/\s/g, "");
          if (!query) { out.innerHTML = '<p class="soft-note">수술명 일부만 입력해도 됩니다. 예: <b>충수</b>, <b>백내장</b>, <b>골절</b></p>'; return; }
          var rows = D.surgeryRows || [], hits = [];
          for (var i = 0; i < rows.length && hits.length < 80; i++) {
            var hay = (rows[i][0] + " " + (rows[i][7] || "")).replace(/\s/g, "");
            if (hay.indexOf(query) > -1) hits.push(rows[i]);
          }
          if (!hits.length) { out.innerHTML = '<p class="soft-note">일치하는 수술이 없습니다.</p>'; return; }
          var html = '<div class="res-card"><h5>' + esc(q.value.trim()) + '<span>' + hits.length + '건</span></h5>' +
            hits.map(function (r) {
              var chips = "";
              if (r[2] || r[3]) chips += '<span><i>1-3</i>' + esc(r[2] || "-") + '</span><span><i>1-5</i>' + esc(r[3] || "-") + '</span>';
              if (r[4] || r[5]) chips += '<span><i>1-7</i>' + esc(r[4] || "-") + '</span><span><i>1-8</i>' + esc(r[5] || "-") + '</span>';
              return '<div class="r-item"><div class="r-head"><b>' + esc(r[0]) + '</b><span class="tag">' + esc(r[1]) + '</span></div>' +
                '<div class="r-chips">' + chips + '</div>' +
                (r[6] ? '<div class="r-note">' + esc(r[6]) + "</div>" : "") + "</div>";
            }).join("") + "</div>" +
            (hits.length >= 80 ? '<p class="hint">80건까지만 표시합니다. 검색어를 좁혀 주세요.</p>' : "");
          out.innerHTML = html;
        }
        q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(render, 120); });
        render();
      }
    };
  }

  /* ═══════════════ 15. 상병코드(KCD) 검색 ═══════════════ */
  function toolKcd() {
    return {
      html: '<div class="search-in"><input id="kcQ" type="search" placeholder="상병명 또는 코드 (예: 급성 충수염, K35)" autocomplete="off"></div>' +
        '<div class="res-list" id="kcOut"></div>' +
        '<p class="hint">KCD-8 3단 분류 1,675개를 넣었습니다. 세분류(4자리)까지 확인해야 할 때는 KOICD를 함께 쓰세요.</p>',
      init: function () {
        var q = $("#kcQ"), out = $("#kcOut"), timer = null;
        function render() {
          var raw = String(q.value || "").trim();
          if (!raw) { out.innerHTML = '<p class="soft-note">상병명 또는 코드 일부를 입력하세요. 예: <b>충수염</b>, <b>K35</b>, <b>고혈압</b></p>'; return; }
          var query = raw.replace(/\s/g, "").toUpperCase();
          var rows = D.kcd || [], hits = [];
          for (var i = 0; i < rows.length && hits.length < 80; i++) {
            var code = rows[i][0].toUpperCase(), name = rows[i][1].replace(/\s/g, "").toUpperCase();
            if (code.indexOf(query) === 0 || name.indexOf(query) > -1) hits.push(rows[i]);
          }
          if (!hits.length) { out.innerHTML = '<p class="soft-note">일치하는 상병코드가 없습니다.</p>'; return; }
          out.innerHTML = '<div class="res-card">' + hits.map(function (r) {
              return '<div class="r-kcd"><span class="code" style="min-width:52px">' + esc(r[0]) + '</span><span>' + esc(r[1]) + "</span></div>";
            }).join("") + "</div>";
        }
        q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(render, 120); });
        render();
      }
    };
  }

  /* 시작 */
  if (window.console && console.info) console.info("든든파트너스 전산 v0.2 · 보험사 " + companies.length + "개사 · 내장 도구 " + TOOLS.length + "종");
})();
