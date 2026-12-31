/**
 * FRC Team 7632 (An Kang Robotics Maker) 官網資料中心（已整合舊官網完整文字與真實圖片）
 * ------------------------------------------------------------------------------------
 * 維護原則：
 * 1. 幹部日常更新只需修改此檔（或連接下方的 Google Sheets CSV 網址），不需更動 HTML/CSS 排版。
 * 2. 所有本地圖片皆已壓縮至 < 300KB 並附雲端備援連結，確保公開根路徑載入迅速。
 * 3. PDF（Sponsor Packet）與報名表單請放「固定雲端連結」，每年只需覆蓋檔案版本即可。
 */

window.TEAM7632_DATA = {
  // =========================================================================
  // 1. 全站核心設定、品牌視覺與固定連結
  // =========================================================================
  site: {
    // 預設網站風格模板："blueprint" | "cyber-pit" | "magpie-editorial" | "industrial-workshop" | "championship-gold"
    defaultTheme: "championship-gold",
    // 是否顯示頂部 EN 雙語切換鈕（待全站英文文案齊備後改為 true 即可一鍵恢復）
    enableLangToggle: false,
    teamNumber: "7632",
    teamNameEn: "An Kang Robotics Maker",
    teamShortName: "TAIWAN",
    teamShortNameEn: "TAIWAN",
    teamNameZh: "新北市立安康高中 FRC 7632 機器人團隊",
    schoolNameZh: "新北市立安康高級中學",
    schoolNameEn: "New Taipei Municipal An Kang High School",
    foundedYear: 2018,
    frcStartYear: 2018,
    mottoZh: "做到最好 Do The Best!",
    mottoEn: "Do The Best!",
    mascotZh: "臺灣藍鵲 (Formosan Blue Magpie)",
    taglineZh: "以臺灣藍鵲的互助精神，打造站上世界舞台的機器人",
    taglineEn: "Inspired by the Formosan Blue Magpie, building robots for the world stage",
    heroDescZh: "新北市立安康高中 FRC 7632 團隊整合機構設計、程式開發、賽場操控與品牌公關，從校園創客基地出發，屢次代表臺灣站上 FIRST 休士頓世界錦標賽舞台。",
    heroDescEn: "Based at New Taipei Municipal An Kang High School, FRC Team 7632 unites mechanical engineering, autonomous software, drive & controls, and outreach to represent Taiwan at the FIRST Championship in Houston.",
    logo: {
      src: "./assets/images/logo-7632.png",
      fallback: "https://drive.google.com/thumbnail?id=1ZL40qWWhlXS0-55F-vAUTyCgMzqOuhz1&sz=w400",
      svgFallback: "./assets/logo-7632.svg"
    },
    // 各分頁頂部 Banner 滿版實景照片設定（日後想換哪一頁的封面圖，直接改這裡即可）
    pageBanners: {
      "about": {
        "src": "./assets/images/banner-about.jpg",
        "alt": "FRC 7632 全體隊員合照",
        "pos": "center 45%"
      },
      "seasons": {
        "src": "./assets/images/banner-seasons.jpg",
        "alt": "FRC 7632 機器人賽場實戰",
        "pos": "center 26%"
      },
      "outreach": {
        "src": "./assets/images/banner-outreach.jpg",
        "alt": "FRC 7632 休士頓 NASA 展開臺灣藍鵲隊旗",
        "pos": "center 27%"
      },
      "sponsors": {
        "src": "./assets/images/banner-sponsors.jpg",
        "alt": "2026 土耳其 Bosphorus 區賽奪冠舉機合影",
        "pos": "center 72%"
      },
      "join": {
        "src": "./assets/images/banner-join.jpg",
        "alt": "加入 FRC 7632 團隊",
        "pos": "center 50%"
      }
    },
    heroSlides: [
      {
        src: "./assets/images/banner-home-slide-0.jpg",
        fallback: "https://drive.google.com/thumbnail?id=1n6FTHjF2MHtLbTH-lGg7rnSSsZb1Mx26&sz=w1400",
        alt: "2026 土耳其 Bosphorus 區域賽聯盟冠軍奪冠瞬間",
        badge: "2026 BOSPHORUS REGIONAL WINNER",
        captionZh: "2026 土耳其 Bosphorus 區域賽奪得聯盟冠軍，與聯盟夥伴共同高舉 7632 機器人歡慶勝利！",
        captionEn: "Celebrating our 2026 Bosphorus Regional Championship win with our alliance partners in Turkey."
      },
      {
        src: "./assets/images/banner-home-slide-1.jpg",
        fallback: "https://drive.google.com/thumbnail?id=1NNE09QPbDKYd4j5F3_pdf4fN9B40GDHp&sz=w1400",
        alt: "FRC 7632 2026 機器人賽場實戰照片",
        badge: "2026 REBUILT™ · ON-FIELD ACTION",
        captionZh: "FRC 7632 機器人於賽場實戰執行 AprilTag 視覺對準與高速循環得分任務。",
        captionEn: "Team 7632's 2026 competition robot executing AprilTag vision alignment and rapid scoring cycles on the field."
      },
      {
        src: "./assets/images/banner-home-slide-2.jpg",
        fallback: "https://drive.google.com/thumbnail?id=1aNFZWSJcFgTatNRPf1FBZINyXQCFfWii&sz=w1400",
        alt: "FRC 7632 休士頓世界錦標賽 NASA 太空中心團隊合照",
        badge: "FIRST CHAMPIONSHIP · HOUSTON",
        captionZh: "遠征美國休士頓世界錦標賽，於 NASA 太空中心前展開臺灣藍鵲隊旗與國旗合影。",
        captionEn: "Team 7632 at Space Center Houston with our Formosan Blue Magpie team banner during the FIRST Championship."
      },
      {
        src: "./assets/images/banner-home-slide-3.jpg",
        fallback: "https://drive.google.com/thumbnail?id=1E5GcpOQYbCozJleZAKIxeJl703AJvTwy&sz=w1400",
        alt: "FRC 7632 團隊合照",
        badge: "AN KANG ROBOTICS MAKER · EST. 2018",
        captionZh: "新北市立安康高中 FRC 7632 全體成員——「做到最好 Do The Best!」",
        captionEn: "New Taipei Municipal An Kang High School FRC Team 7632 — Do The Best!"
      }
    ],
    heroStats: [
      { value: "2018", labelZh: "FRC創隊年份", labelEn: "FRC Founded" },
      { value: "25+", labelZh: "FRC競賽獲獎榮耀", labelEn: "FRC Competition Honors" },
      { value: "4", labelZh: "核心專業分組", labelEn: "Core Divisions" },
      { value: "100%", labelZh: "學生自主研發", labelEn: "Student Built" }
    ],
    telemetrySpecs: [
      { labelZh: "底盤傳動系統", labelEn: "DRIVETRAIN", valueZh: "SDS MK5N 向量輪底盤", valueEn: "SDS MK5N Swerve" },
      { labelZh: "視覺定位與自動導航", labelEn: "VISION & AUTO", valueZh: "Orin Nano + AprilTag 視覺", valueEn: "Orin Nano + AprilTag Vision" },
      { labelZh: "核心控制主機", labelEn: "CONTROLLER", valueZh: "NI roboRIO 2.0 / CAN 匯流排", valueEn: "NI roboRIO 2.0 / CAN" },
      { labelZh: "團隊精神標語", labelEn: "TEAM MOTTO", valueZh: "做到最好 Do The Best!", valueEn: "Do The Best!" }
    ],
    contact: {
      addressZh: "231 新北市新店區安興路 25 號（機器人創客實驗室）",
      addressEn: "No. 25, Anxing Rd., Xindian Dist., New Taipei City 231, Taiwan (Robotics Maker Lab)",
      email: "team7632@akhs.ntpc.edu.tw",
      flyingVUrl: "https://www.flyingv.cc/projects/37074",
      sponsorPacketUrl: "https://canva.link/kdo0mbkn9woyb09",
      csrProposalPdfUrl: "https://canva.link/kdo0mbkn9woyb09",
      sponsorInquiryFormUrl: "#sponsors",
      // 8 月開放招募時填入當年度 Google 報名表單網址，並將下方 join.isRecruitingOpen 改為 true
      joinFormUrl: ""
    },
    socials: [
      { id: "facebook", name: "Facebook", handle: "FRCTeam7632", url: "https://www.facebook.com/FRCTeam7632/", qrUrl: "https://quickchart.io/qr?size=360&ecLevel=H&margin=1&text=https%3A%2F%2Fwww.facebook.com%2FFRCTeam7632%2F" },
      { id: "instagram", name: "Instagram", handle: "@frc_team_7632", url: "https://www.instagram.com/frc_team_7632/", qrUrl: "https://quickchart.io/qr?size=360&ecLevel=H&margin=1&text=https%3A%2F%2Fwww.instagram.com%2Ffrc_team_7632%2F" },
      { id: "youtube", name: "YouTube", handle: "@FRCTeam-7632", url: "https://www.youtube.com/@FRCTeam-7632" },
      { id: "github", name: "GitHub", handle: "team7632", url: "https://github.com/team7632" },
      { id: "tba", name: "The Blue Alliance", handle: "Team 7632", url: "https://www.thebluealliance.com/team/7632" }
    ],
    // 首頁與最新賽季內嵌之官方精華影片（YouTube Embed）
    featuredVideo: {
      badge: "OFFICIAL SHOWCASE · 實戰精華影片",
      title: "直擊 FRC Team 7632 賽場實戰與團隊精神",
      subtitle: "透過實機影像見證安康高中學生自主研發、高速向量輪位移與國際賽事團隊協作的真實威力。",
      embedUrl: "https://www.youtube.com/embed/-1uBUSaEQXE?rel=0",
      watchUrl: "https://youtu.be/-1uBUSaEQXE"
    },
    // 外掛 Google Sheets（CSV 發布連結，啟用後會即時同步活動列表）
    googleSheets: {
      enabled: false,
      eventsCsvUrl: "",
      seasonsCsvUrl: "",
      sponsorsCsvUrl: ""
    }
  },

  // =========================================================================
  // 2. 首頁最新亮點導流卡片（固定 3 張：最新賽季 / 最新機型 / 最新活動）
  // =========================================================================
  homeHighlights: [
    {
      "category": "最新賽季｜2026 REBUILT™",
      "badge": "世錦賽永續獎 × 區域賽冠軍",
      "title": "2026 土耳其奪冠並獲休士頓 Daly 分區前 8 強與永續獎",
      "summary": "於土耳其 Bosphorus 區賽勇奪聯盟冠軍與自動控制獎、Yeditepe 區賽亞軍與品質獎，並在休士頓世錦賽奪下團隊永續獎與前 8 強，更於雙北季後賽再奪聯盟冠軍與 IMPACT 獎。",
      "ctaText": "查看 2026 賽季專頁與完整戰績",
      "route": "#season/2026",
      "image": "./assets/images/highlight-card-1.jpg",
      "accent": "blue",
      "preferCustomImage": true
    },
    {
      "category": "2027 遠征計畫｜臺灣 × 荷蘭區域賽",
      "badge": "清寒圓夢 × 2027 募款啟動",
      "title": "2027 挑戰臺灣暨荷蘭區域賽，支持學子出國圓夢",
      "summary": "年度遠征預算 NT$ 390 萬（尚待募集約 NT$ 150 萬），優先補助 3 名清寒學生全額出國參賽；誠摯邀請企業經費、加工設備贊助或 CSR 永續共創。",
      "ctaText": "查看 2027 預算與贊助方案",
      "route": "#sponsors-2027",
      "image": "./assets/images/highlight-card-2.jpg",
      "accent": "cyan",
      "preferCustomImage": true
    },
    {
      "category": "最新推廣｜領航創新之路（25 項實績）",
      "badge": "AI × FRC 科技人才中心",
      "title": "成立「新北市 AI × FRC 科技人才中心」，深耕跨校領航與科普推廣",
      "summary": "完整收錄 2020–2026 共 25 筆領航與推廣實績：包含科技人才中心成立、故宮展出投壺機器人、新北 7 校扎根總籌、教育廣播電台專訪、家庭創客日與 AI × Robotics 研討會。",
      "ctaText": "瀏覽完整領航與推廣實績",
      "route": "#outreach",
      "image": "./assets/images/hero-team-2.jpg",
      "accent": "amber",
      "autoSource": "latestEvent"
    }
  ],

  // =========================================================================
  // 3. 關於我們（整合舊官網團隊介紹、臺灣藍鵲精神、四大核心分組與大事記）
  // =========================================================================
  about: {
    "leadZh": "凝聚高中生的工程熱情與跨領域協作精神，讓「做到最好 Do The Best!」成為團隊迎接每次挑戰的共同信念。",
    "leadEn": "Uniting high school students' passion for engineering and interdisciplinary teamwork under our motto: Do The Best!",
    "paragraphsZh": [
      "我們是新北市立安康高中 FRC 7632（An Kang Robotics Maker）機器人團隊，自 2013 年成立以來，匯聚了一群熱愛機構工程、程式開發、電控整合與創意設計的高中生。每個賽季，我們都從零開始進行規劃、建模、加工與測試，在緊湊的備賽節奏中培養解決問題的能力與抗壓韌性。",
      "隊徽以校園常見的「臺灣藍鵲」為設計意象。臺灣藍鵲以護巢行為與群體互助育雛的習性聞名，象徵團隊合作、勇於承擔與彼此扶持的核心價值——每位成員不僅在各自崗位上全力以赴，更在關鍵時刻成為隊友最堅實的後盾。",
      "近年來團隊屢創佳績：2025 年榮獲 FRC 臺灣區域賽「工程啟發獎」，並於美國休士頓世界冠軍賽奪得 Hopper 分區聯盟第三名；2026 年再奪土耳其 Bosphorus 區域賽聯盟冠軍，並於休士頓世界冠軍賽 Daly 分區獲頒「團隊永續獎」與前 8 強聯盟殊榮。未來我們將持續秉持「Do The Best!」精神，深化科普推廣與國際交流。"
    ],
    "advisor": {
      "name": "蘇鼎欽 老師",
      "role": "FRC Team 7632 指導教練",
      "schoolRole": "新北市立安康高級中學 生活科技教師 / 資訊科技教師",
      "honors": [
        "榮獲 2017 年教育部師鐸獎",
        "2024 新北創客 10 週年－「新北創客大師 Maker X Master」",
        "新北市 FRC 扎根計畫總籌核心推手"
      ]
    },
    "subteams7": [
      {
        "name": "隊長",
        "desc": "統籌本隊所有事務與跨組協調"
      },
      {
        "name": "機構組",
        "desc": "機器人機構設計與精密加工"
      },
      {
        "name": "程式組",
        "desc": "控制程式撰寫與基礎配電整合"
      },
      {
        "name": "操作組",
        "desc": "賽場操控機器人與臨場策略研擬"
      },
      {
        "name": "觀賽組",
        "desc": "統整競賽情蒐數據與選隊分析"
      },
      {
        "name": "場地組",
        "desc": "製作及加工校內模擬比賽場地"
      },
      {
        "name": "募資組",
        "desc": "品牌行銷、企業提案與文件統籌"
      }
    ],
    "whatIsFrc": {
      "eyebrow": "WHAT IS FIRST® ROBOTICS COMPETITION?",
      "title": "30 秒看懂 FRC｜全球高中生最高殿堂機器人競賽",
      "summary": "FIRST Robotics Competition（FRC）是全球規模最大、規格最接近真實工程業界的高中生機器人賽事。每支隊伍必須在極短的 6 週造機期內，從零設計、加工、配線、撰寫程式並打造出重達 56 公斤的工業級競賽機器人，在跨國 3 對 3 聯盟賽中展現機械、電控、AI 視覺與團隊營運的綜合實力。",
      "highlights": [
        {
          "value": "24+ 國",
          "label": "全球跨國數萬名高中生同場競技"
        },
        {
          "value": "56 kg",
          "label": "工業規格大型全向競賽機器人"
        },
        {
          "value": "6 週",
          "label": "高強度從零設計、CNC 加工與驗證"
        },
        {
          "value": "7%",
          "label": "美國 MIT 麻省理工新生曾參與 FRC"
        }
      ]
    },
    "pillars": [
      {
        "icon": "fa-feather-pointed",
        "title": "臺灣藍鵲互助精神",
        "titleEn": "Formosan Blue Magpie Teamwork",
        "desc": "學長姐傳承技術經驗，跨年級協作共同面對高強度賽場挑戰。"
      },
      {
        "icon": "fa-gears",
        "title": "全流程自主工程研發",
        "titleEn": "Full-Cycle Student Engineering",
        "desc": "從 3D CAD 機構設計、CNC 零件加工到自動駕駛視覺導航，皆由學生主導完成。"
      },
      {
        "icon": "fa-earth-asia",
        "title": "STEM 教育與永續推廣",
        "titleEn": "STEM Education & Sustainability",
        "desc": "舉辦國中小創客營隊、偏鄉科普工作坊與國際隊伍技術交流。"
      }
    ],
    "departments": [
      {
        "id": "mech",
        "name": "機構組",
        "nameEn": "Mechanical Engineering",
        "icon": "fa-gears",
        "subtitle": "從 3D 數位建模到高精度實體製造的硬體核心",
        "focus": "負責全機架構設計、Solid Edge / NX CAM / Onshape 3D CAD/CAM 建模加工、傳動比計算、氣動系統整合，以及 CNC 銑削與雷射切割加工。從底盤剛性到取放球機構的每一處公差，皆由學生反覆驗證與優化。",
        "skills": [
          "Solid Edge / NX CAM / Onshape",
          "SDS MK5N 向量輪底盤",
          "CNC 鋁件加工",
          "氣動與傳動系統"
        ],
        "metrics": [
          {
            "label": "核心設計工具",
            "value": "Solid Edge / NX CAM / Onshape"
          },
          {
            "label": "加工製程",
            "value": "CNC 銑削 / 雷射切割 / 3D列印"
          },
          {
            "label": "底盤架構",
            "value": "四輪獨立全向舵輪 (Swerve)"
          },
          {
            "label": "研發週期",
            "value": "6 週高強度原型開發與實戰測試"
          }
        ]
      },
      {
        "id": "prog",
        "name": "程式組",
        "nameEn": "Software & Autonomous",
        "icon": "fa-code",
        "subtitle": "賦予機器人自動導航與智慧決策的大腦",
        "focus": "使用 Java 與 WPILib 開發機器人控制系統，結合 Jetson Orin Nano 進行 AprilTag 視覺定位與卡爾曼濾波器姿態估測，並透過 PathPlanner 規劃高效率的自動階段多球路徑。",
        "skills": [
          "Java / WPILib",
          "Orin Nano + AprilTag 視覺",
          "PathPlanner 自動路徑",
          "PIDF 閉迴路控制"
        ],
        "metrics": [
          {
            "label": "開發語言與框架",
            "value": "Java / WPILib Command-Based"
          },
          {
            "label": "視覺辨識系統",
            "value": "Orin Nano + AprilTag 視覺"
          },
          {
            "label": "運動控制",
            "value": "Swerve Odometry + PIDF"
          },
          {
            "label": "版本控管",
            "value": "Git / GitHub 團隊協作"
          }
        ]
      },
      {
        "id": "ctrl",
        "name": "操控組",
        "nameEn": "Drive & Controls",
        "icon": "fa-gamepad",
        "subtitle": "賽場臨場決策、人機操控調校與核心電控整合",
        "focus": "負責賽場上的雙人協同操駕（Driver 與 Operator）、賽前聯盟戰術推演、Driver Station 控制介面客製化，並調校 roboRIO、PDH 電力分配與 CAN Bus 訊號線路的穩定度。",
        "skills": [
          "賽場雙人協同操駕",
          "Driver Station 介面",
          "CAN Bus / 電控配線",
          "賽局戰術與臨場應變"
        ],
        "metrics": [
          {
            "label": "操駕配置",
            "value": "Driver + Operator 雙人協作"
          },
          {
            "label": "控制中樞",
            "value": "NI roboRIO 2.0 / REV PDH"
          },
          {
            "label": "通訊架構",
            "value": "CAN Bus / 6GHz 賽場無線電"
          },
          {
            "label": "戰術核心",
            "value": "極速循環得分與防守反制"
          }
        ]
      },
      {
        "id": "pr",
        "name": "公關組",
        "nameEn": "PR, Sustainability & Outreach",
        "icon": "fa-bullhorn",
        "subtitle": "連結企業夥伴、記錄團隊故事並擴大社會影響力",
        "focus": "統籌企業贊助提案、FlyingV 募資企劃、Impact Award 與團隊永續獎全英文簡報、社群影音紀實，以及國中小與社區 STEM 科普工作坊。",
        "skills": [
          "Impact / 永續發展獎",
          "企業贊助與募資企劃",
          "國際隊伍英文簡報",
          "社區 STEM 科普推廣"
        ],
        "metrics": [
          {
            "label": "國際大獎實績",
            "value": "工程啟發獎 & 團隊永續獎"
          },
          {
            "label": "媒體經營",
            "value": "Instagram / YouTube / 官方網站"
          },
          {
            "label": "設計輸出",
            "value": "隊服視覺 / 維修站看板 / 成果冊 / 公關品"
          },
          {
            "label": "社會回饋",
            "value": "跨校交流與偏鄉創客營隊"
          }
        ]
      }
    ],
    "milestones": [
      {
        "year": "2026",
        "title": "成立「新北市 AI × FRC 科技人才中心」、世錦賽永續獎與土耳其奪冠",
        "desc": "3 月土耳其 Bosphorus 區賽聯盟冠軍與自動控制獎、Yeditepe 區賽亞軍與品質獎；4 月獲新北市長授旗征戰休士頓世錦賽，奪得 Daly 分區前 8 強與團隊永續獎；8 月雙北季後賽榮獲聯盟冠軍與 IMPACT 獎；11 月正式於校內成立「新北市 AI × FRC 科技人才中心」。"
      },
      {
        "year": "2025",
        "title": "工程啟發獎、創新控制獎與休士頓 Hopper 分區聯盟季軍",
        "desc": "於 FRC 臺灣區域賽奪工程啟發獎、夏威夷區域賽獲創新控制獎；休士頓世界冠軍賽成為唯一挺進聯盟賽之臺灣隊伍並首度擔任分區聯盟隊長，勇奪 Hopper 分區季軍；12 月受邀於 AI x Robotics 研討會發表。"
      },
      {
        "year": "2024",
        "title": "土耳其區域賽亞軍與品質獎、台北亞聯扶少團授證",
        "desc": "於 FRC 土耳其區域賽奪得聯盟亞軍與品質獎，FTC 臺灣區賽獲聯盟冠軍副隊長獎；正式授證成為台北亞聯扶少團，並持續舉辦 Maker Faire 與世界腦麻日科技闖關推廣。"
      },
      {
        "year": "2023",
        "title": "跨國線上交流與四校聯合新手培訓營",
        "desc": "與 5 支國際 FRC 及 FTC 隊伍進行線上技術交流，並籌辦四校聯合新手培訓營，協助樹林、三民、泰山與中和高中共同成長。"
      },
      {
        "year": "2018–2019",
        "title": "FRC Team 7632 正式成軍並遠征澳洲（國際賽啟航）",
        "desc": "2018 年正式註冊成立 FRC Team 7632，2019 年以新秀姿態遠征澳洲 Southern Cross 區域賽，返臺奪下中科季後賽冠軍與企業家精神獎，並自 2020 年起擔任新北市 FRC 領航推廣團隊。"
      },
      {
        "year": "2013–2015",
        "title": "安康創客團隊成立並開啟 10+ 年 STEM 推廣深耕",
        "desc": "2013 年於安康高中成立機器人創客團隊（蟬聯多屆全國 PowerTech 冠軍），並自 2015 年起持續深耕新北創客與 STEM 科普推廣逾十年。"
      }
    ]
  },

  // =========================================================================
  // 4. 賽季與戰績（標準賽季模板子頁 + 完整 2024–2026 FRC & FTC 賽事時間軸）
  // =========================================================================
  seasons: [
    {
      "year": "2026",
      "gameName": "REBUILT™",
      "robotName": "7632-2026",
      "tagline": "土耳其 Bosphorus 區賽冠軍 × 休士頓 Daly 分區前 8 強與團隊永續獎 × 雙北季後賽冠軍與 IMPACT 獎",
      "status": "最新賽季",
      "heroImage": "./assets/images/robot-match-2026.jpg",
      "heroImageFallback": "https://drive.google.com/thumbnail?id=1NNE09QPbDKYd4j5F3_pdf4fN9B40GDHp&sz=w1400",
      "galleryImage": "./assets/images/hero-team-3.jpg",
      "galleryCaption": "2026 土耳其 Bosphorus 區域賽奪冠舉機合影（Alliance: 7632 / 11166 / 8725）",
      "gameOverview": "2026 REBUILT™ 考驗機器人於高動態場地中進行精準視覺對準、高速連續循環取放得分，以及聯盟協同完成終局任務的綜合系統穩定度。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2026",
      "techBinderUrl": "",
      "summary": "2026 賽季（民國 115 年）是 Team 7632 全面開花的一年：從 1 月 FTC 臺灣區賽最佳策略關係獎首席起步，3 月遠征土耳其雙站奪冠摘亞並包辦自動控制獎與品質獎，4 月於美國休士頓世錦賽 Daly 分區打進前 8 強聯盟並獲頒團隊永續獎，8 月更於雙北季後賽橫掃聯盟冠軍與 IMPACT 獎。",
      "numberedSpecs": [
        {
          "no": "01",
          "title": "底盤配置",
          "detail": "SDS MK5N 向量輪底盤（Swerve Drive）"
        },
        {
          "no": "02",
          "title": "邊緣 AI 視覺",
          "detail": "NVIDIA Jetson Orin Nano + AprilTag 姿態估測"
        },
        {
          "no": "03",
          "title": "電控與通訊",
          "detail": "NI roboRIO 2.0 + REV PDH + 全 CAN Bus + 6GHz 無線電"
        },
        {
          "no": "04",
          "title": "CAD / CAM",
          "detail": "Solid Edge / NX CAM / Onshape 設計與 CNC 鋁件加工"
        },
        {
          "no": "05",
          "title": "控制軟體",
          "detail": "Java WPILib Command-Based + PathPlanner 閉迴路自動控制"
        }
      ],
      "specs": {
        "mechanical": [
          "底盤重心與結構剛性經多輪撞擊測試最佳化，兼顧全向高速位移與場上推擠對抗",
          "結合 CNC 鋁件加工、雷射切割與 3D 列印複合製程，達成零件高精度公差與輕量化",
          "模組化快修結構與透明防護側板整合企業贊助識別，支援淘汰賽場間高效率檢修"
        ],
        "electrical": [
          "採用工業級防呆線束規劃與 CAN Bus 分區走線，勇奪土耳其 Yeditepe 區賽 Quality Award",
          "針對高密度國際賽場導入 6GHz 通訊與抗干擾配置，確保長賽程訊號零斷線",
          "建立電池編號循環與壓降檢測機制，維持連日高強度淘汰賽的穩定動力輸出"
        ],
        "programming": [
          "融合 Swerve Odometry、PIDF 閉迴路與卡爾曼濾波器，大幅提升高速移動中的定位精度",
          "由 Orin Nano 即時辨識 AprilTag 實現自動對準，顯著降低操駕手在高壓賽事下的誤差",
          "規劃多路徑自動得分策略，於土耳其 Bosphorus 區賽勇奪 Autonomous Award 自動控制獎"
        ]
      },
      "results": [
        {
          "event": "2026.08 FRC 雙北季後賽（115.08）",
          "ranking": "聯盟冠軍（Alliance Winner）",
          "awards": [
            {
              "name": "聯盟冠軍 + FIRST Impact Award",
              "reason": "展現全季成熟機型穩定度與跨校領航、社區科普推廣的深遠影響力，包辦賽場競技與最高團隊榮譽。"
            }
          ]
        },
        {
          "event": "2026.04 FRC 休士頓世界冠軍賽（Daly Division）",
          "ranking": "Daly 分區前 8 強聯盟",
          "awards": [
            {
              "name": "Team Sustainability Award 團隊永續獎",
              "reason": "以完整的財務規劃、跨屆傳承制度、FlyingV 群眾募資透明度及長期企業產學夥伴關係，獲世界賽評審團肯定。"
            }
          ]
        },
        {
          "event": "2026.03 FRC 土耳其 Bosphorus 區賽",
          "ranking": "Regional Winners 聯盟冠軍",
          "awards": [
            {
              "name": "聯盟冠軍 + Autonomous Award 自動控制獎",
              "reason": "憑藉高精準 AprilTag 視覺定位與多路徑自動程式，在淘汰賽展現極高循環得分率並奪下冠軍。"
            }
          ]
        },
        {
          "event": "2026.03 FRC 土耳其 Yeditepe 區賽",
          "ranking": "Regional Finalists 聯盟亞軍",
          "awards": [
            {
              "name": "聯盟亞軍 + Quality Award 品質獎",
              "reason": "全機加工公差一致、電控收線工整且具備賽場耐撞可靠性，獲評審頒發品質大獎。"
            }
          ]
        },
        {
          "event": "2026.01 FTC 臺灣區賽（115.01）",
          "ranking": "Connect Award 1st Place",
          "awards": [
            {
              "name": "FTC 最佳策略關係獎首席",
              "reason": "展現深厚的產官學社群連結、科技推廣影響力與高一生力軍實戰銜接成果。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "https://www.youtube.com/embed/-1uBUSaEQXE?rel=0",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632",
        "cadUrl": "",
        "notebookSummary": "完整記錄 SDS MK5N 向量輪底盤調校、Orin Nano + AprilTag 視覺濾波實驗、6 週高強度造機歷程與休士頓世錦賽永續簡報。"
      }
    },
    {
      "year": "2025",
      "gameName": "REEFSCAPE℠",
      "robotName": "7632-2025",
      "tagline": "FRC 臺灣區賽工程啟發獎 × 夏威夷創新控制獎 × 休士頓 Hopper 分區聯盟第三名",
      "status": "歷史突破",
      "heroImage": "./assets/images/season-2025.jpg",
      "heroImageFallback": "https://drive.google.com/thumbnail?id=1aNFZWSJcFgTatNRPf1FBZINyXQCFfWii&sz=w1400",
      "galleryImage": "./assets/images/hero-team-1.jpg",
      "galleryCaption": "2025 遠征休士頓世界冠軍賽，寫下臺灣隊伍多項歷史紀錄",
      "gameOverview": "2025 REEFSCAPE℠ 以海洋生態為主題，要求機器人精準將計分物件放置於多層 Reef 結構並完成終局懸掛，極度考驗升降精度與自動化對位。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2025",
      "techBinderUrl": "",
      "summary": "2025 賽季（民國 114 年）寫下臺灣 FRC 參賽史多項里程碑：於臺灣區域賽榮獲工程啟發獎、夏威夷區域賽獲創新控制獎；在美國休士頓世界冠軍賽成為唯一挺進聯盟賽的臺灣隊伍，並首度於分區聯盟賽擔任隊長，勇奪 Hopper 分區聯盟第三名。",
      "numberedSpecs": [
        {
          "no": "01",
          "title": "底盤系統",
          "detail": "高剛性四輪 Swerve 全向底盤搭配低重心機構配置"
        },
        {
          "no": "02",
          "title": "多層得分機構",
          "detail": "多段高精度升降系統結合快速取放爪具"
        },
        {
          "no": "03",
          "title": "自動對位系統",
          "detail": "視覺輔助一鍵自動對準＋狀態機整合控制"
        },
        {
          "no": "04",
          "title": "賽事里程碑",
          "detail": "臺灣首度於休士頓世錦賽分區聯盟擔任隊長並摘季軍"
        }
      ],
      "specs": {
        "mechanical": [
          "多段高精度升降機構結合穩定取放爪具，適應多層 Reef 得分需求",
          "高剛性四輪 Swerve 底盤與低重心配置，強化高速對抗穩定度",
          "全機由學生完成 3D CAD、CNC 加工與 6 週原型迭代驗證"
        ],
        "electrical": [
          "精簡化電控盒模組佈局搭配 REV PDH 與多組位置感測回饋",
          "Driver + Operator 雙人協同操駕介面最佳化，縮短得分週期",
          "完善電池編號循環管理，支撐高強度世界賽淘汰賽程"
        ],
        "programming": [
          "自主研發一鍵啟動自動定位系統，結合視覺辨識自動對準得分點",
          "以 PIDF 與狀態機無縫串接升降、對準與釋放動作，勇奪夏威夷創新控制獎",
          "賽前累積大量實機日誌回放與模擬測試，確保自動階段高命中率"
        ]
      },
      "results": [
        {
          "event": "2025.08 FRC 雙北季後賽（114.08）",
          "ranking": "聯盟冠軍（Alliance Winner）",
          "awards": [
            {
              "name": "聯盟冠軍 + Judges' Award 評審獎",
              "reason": "展現優異賽場表現與學弟妹交接練兵成果，雙料獲獎。"
            }
          ]
        },
        {
          "event": "2025.04 FRC 休士頓世界冠軍賽（Hopper Division）",
          "ranking": "Hopper 分區聯盟第三名（分區聯盟隊長）",
          "awards": [
            {
              "name": "臺灣隊伍休士頓歷史性突破",
              "reason": "2025 冠軍賽唯一挺進聯盟賽的臺灣隊伍，臺灣首次於冠軍賽分區聯盟賽擔任隊長，並奪得 Hopper 分區聯盟第三名。"
            }
          ]
        },
        {
          "event": "2025.03 FRC 夏威夷區域賽 & 臺灣區域賽",
          "ranking": "雙區域賽斬獲技術與團隊大獎",
          "awards": [
            {
              "name": "Engineering Inspiration Award 工程啟發獎（臺灣區賽）",
              "reason": "長期深耕校園與社區 STEM 推廣，啟發無數青少年投入機器人工程。"
            },
            {
              "name": "Innovation in Control Award 創新控制獎（夏威夷區賽）",
              "reason": "以高度整合的視覺自動定位與閉迴路控制顯著提升得分穩定性。"
            }
          ]
        },
        {
          "event": "2025.01 FTC 臺灣區賽（114.01）",
          "ranking": "Inspire Award 2nd Place",
          "awards": [
            {
              "name": "FTC 創意啟發次席",
              "reason": "憑藉完整的工程筆記脈絡、穩健機體設計與熱忱的推廣精神獲得高階綜合獎項肯定。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632",
        "cadUrl": "",
        "notebookSummary": "詳實記錄自動定位演算法調參、雙區域賽備戰與休士頓世界賽聯盟戰術策略。"
      }
    },
    {
      "year": "2024",
      "gameName": "CRESCENDO℠",
      "robotName": "7632-2024",
      "tagline": "土耳其區域賽聯盟亞軍與品質獎 × FTC 臺灣區賽聯盟冠軍副隊長獎",
      "status": "經典賽季",
      "heroImage": "./assets/images/season-2024.jpg",
      "gameOverview": "2024 CRESCENDO℠ 以音樂節奏為主題，考驗機器人快速從地面吸取 Note、精準遠近射擊得分並於終局吊掛 Stage 的極速循環能力。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2024",
      "techBinderUrl": "",
      "summary": "2024 賽季（民國 113 年）團隊在 FRC 與 FTC 雙線齊發：1 月於 FTC 臺灣區賽奪下聯盟冠軍副隊長獎，3 月遠征土耳其 FRC 區域賽以高效率射擊與優異工藝品質奪下聯盟亞軍與品質獎。",
      "specs": {
        "mechanical": [
          "高速地面吸球機構搭配低摩擦導槽與可調角度雙飛輪射擊模組",
          "強化車體結構與標準化加工品質，贏得區域賽 Quality Award",
          "模組化空運快拆設計，大幅縮短海外組裝與檢修時間"
        ],
        "electrical": [
          "高電流飛輪馬達獨立保護迴路與感測器防誤吸偵測",
          "整潔化 CAN Bus 與配電盤線束管理，展現工業級電控品質",
          "強化電池壓降監控與長途運輸備品防潮防護"
        ],
        "programming": [
          "基於距離查表自動調整射擊轉速與仰角，提升得分命中率",
          "導入 PathPlanner 多球自動階段路徑規劃",
          "強化 Driver Station 即時狀態回饋，提升雙人操駕流暢度"
        ]
      },
      "results": [
        {
          "event": "2024.03 FRC 土耳其區域賽（113.03）",
          "ranking": "Regional Finalists 聯盟亞軍",
          "awards": [
            {
              "name": "聯盟亞軍 + Quality Award 品質獎",
              "reason": "以高度穩定的賽場循環與高工藝完成度，於跨國賽場勇奪亞軍與品質大獎。"
            }
          ]
        },
        {
          "event": "2024.01 FTC 臺灣區賽（113.01）",
          "ranking": "Winning Alliance 聯盟冠軍",
          "awards": [
            {
              "name": "聯盟冠軍副隊長獎（Winning Alliance 1st Team Selected）",
              "reason": "在 FTC 賽制中展現絕佳聯盟協同戰力，協助聯盟奪冠。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632",
        "cadUrl": "",
        "notebookSummary": "包含飛輪射擊落點實驗數據、品質檢核表與海外賽後勤手冊。"
      }
    },
    {
      "year": "2023",
      "gameName": "CHARGED UP℠",
      "robotName": "7632-2023",
      "tagline": "夏威夷區域賽入選 8 強聯盟 × 四校聯合新手培訓 × 6 支國際友隊技術交流",
      "status": "歷屆賽季",
      "heroImage": "./assets/images/season-2023.jpg",
      "gameOverview": "2023 CHARGED UP℠ 考驗雙類型計分物件（Cube / Cone）精準夾取與終局斜坡充電站自動平衡穩定度。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2023",
      "summary": "2023 賽季（民國 112 年）團隊遠征夏威夷區域賽成功入選 8 強聯盟，並與五支國外 FRC 及 FTC 隊伍進行跨國線上技術切磋，同時於國內籌辦四校聯合新手培訓營，全面升級國際競爭力。",
      "specs": {
        "mechanical": [
          "雙物體（Cube / Cone）夾取手臂機構與低重心穩定底盤",
          "針對充電站斜坡爬升最佳化底盤配重與防滑設計",
          "建立校內標準備料與海外工具箱規範"
        ],
        "electrical": [
          "整合 IMU 陀螺儀傾角感測供充電站自動平衡回饋",
          "導入賽前通電安全檢查表，提升系統出勤率",
          "落實電池健康度追蹤管理"
        ],
        "programming": [
          "開發斜坡自動平衡 PID 控制演算法",
          "深化 Git / GitHub 版本控管與團隊協作流程",
          "建立賽事數據情蒐與聯盟選隊策略框架"
        ]
      },
      "results": [
        {
          "event": "2023.03 FRC 夏威夷區域賽（112.03）",
          "ranking": "入選 8 強聯盟",
          "awards": [
            {
              "name": "夏威夷區域賽入選 8 強聯盟",
              "reason": "於高強度海外區域賽穩定完賽並晉級淘汰賽 8 強聯盟，奠定 2024–2026 奪冠基礎。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632",
        "cadUrl": "",
        "notebookSummary": "記錄自動平衡 PID 調參數據與國際交流技術筆記。"
      }
    },
    {
      "year": "2022",
      "gameName": "RAPID REACT℠",
      "robotName": "7632-2022",
      "tagline": "FRC 臺灣區域賽聯盟亞軍與評審獎 × 疫後實體賽強勢回歸",
      "status": "歷屆賽季",
      "heroImage": "./assets/images/season-2022.jpg",
      "gameOverview": "2022 RAPID REACT℠ 要求機器人快速吸取 Cargo 射入高低籃框，並於終局挑戰多層橫桿攀爬。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2022",
      "summary": "2022 賽季（民國 111 年）於首屆 FRC 臺灣區域賽奪下聯盟亞軍與評審獎，展現疫情期間於 2020 臺中 5G 區域賽奪冠與 2021 南科模擬賽奪冠所累積的深厚研發底蘊。",
      "specs": {
        "mechanical": [
          "高效率 Cargo 吸球輸送與射擊機構設計",
          "多段式橫桿攀爬機構，提升終局得分爆發力",
          "同步輔導石碇高中等新創隊伍建立機構加工基礎"
        ],
        "electrical": [
          "標準化線束編號與馬達電流過載保護",
          "整合視覺目標追蹤感測與穩定供電配置",
          "完善賽前檢核表制度"
        ],
        "programming": [
          "開發並開源團隊共用程式庫 FRCLibakrm_Lib",
          "實作多段自動射擊與底盤控制演算法",
          "落實 Git 版本控制與跨屆程式交接"
        ]
      },
      "results": [
        {
          "event": "2022.03 FRC 臺灣區域賽（111.03）",
          "ranking": "Regional Finalists 聯盟亞軍",
          "awards": [
            {
              "name": "聯盟亞軍 + Judges' Award 評審獎",
              "reason": "展現優異賽場表現與深耕臺灣 FRC 社群的領航精神，獲評審團一致肯定。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632/FRCLibakrm_Lib",
        "cadUrl": "",
        "notebookSummary": "收錄 FRCLibakrm_Lib 開源架構與臺灣區域賽實戰紀錄。"
      }
    },
    {
      "year": "2020-2021",
      "gameName": "INFINITE RECHARGE℠",
      "robotName": "7632-2020/21",
      "tagline": "臺中 5G 數位區域賽聯盟冠軍與工業設計獎 × 南科臺灣模擬賽聯盟冠軍",
      "status": "疫期連霸",
      "heroImage": "./assets/images/season-2020-2021.jpg",
      "gameOverview": "2020–2021 INFINITE RECHARGE℠ 因全球疫情延續雙年度同一賽題，考驗精準收集並遠距發射 Power Cell、控制轉盤與終局平衡吊掛能力。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2020",
      "summary": "2020–2021 年（民國 109–110 年）疫情期間海外賽事停辦，Team 7632 持續深耕技術研發與新北領航扎根計畫，接連於臺中 5G 數位區域賽勇奪聯盟冠軍與工業設計獎，並於南科臺灣 FRC 模擬賽蟬聯聯盟冠軍。",
      "specs": {
        "mechanical": [
          "整合高效率球體吸入、儲球輸送槽與高速飛輪發射機構，榮獲工業設計獎肯定",
          "強化結構輕量化與模組化維修佈局，因應國內多場實戰驗證與快速迭代",
          "擔任新北市 FRC 扎根計畫總籌學校，帶領 7 所高中共同建立機構加工基礎"
        ],
        "electrical": [
          "建立標準化配電盤配置、氣動模組管路管理與高負載射擊馬達電流保護",
          "整合視覺感測回饋輔助遠距瞄準，提升連續射擊穩定性",
          "導入隊內固定電池循環檢測與維護表單"
        ],
        "programming": [
          "開發視覺目標對準與飛輪轉速閉迴路控制演算法，大幅提升高塔命中率",
          "持續擴充團隊 Java 共用模組並分享予新北市跨校聯訓友隊",
          "建立自主階段路徑測試與賽前模擬驗證流程"
        ]
      },
      "results": [
        {
          "event": "2021.04 南科臺灣 FRC 模擬賽（110.04）",
          "ranking": "聯盟冠軍（Alliance Winner）",
          "awards": [
            {
              "name": "聯盟冠軍",
              "reason": "展現成熟的 INFINITE RECHARGE 機型迭代成果與高穩定度自動射擊表現，勇奪聯盟冠軍。"
            }
          ]
        },
        {
          "event": "2020.11 FRC 科學園區臺中 5G 數位區域賽（109.11）",
          "ranking": "聯盟冠軍（Alliance Winner）",
          "awards": [
            {
              "name": "聯盟冠軍 + Industrial Design Award 工業設計獎",
              "reason": "以兼顧機能美感、結構強度與場上高得分率的整體機體設計，雙料抱回冠軍與工業設計獎。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632/FRCLibakrm_Lib",
        "cadUrl": "",
        "notebookSummary": "紀錄疫情期間雙年度連續奪冠之射擊機構迭代、工業設計簡報與 7 校聯合培訓歷程。"
      }
    },
    {
      "year": "2019",
      "gameName": "DESTINATION: DEEP SPACE",
      "robotName": "7632-2019",
      "tagline": "FRC 新秀元年遠征澳洲 Southern Cross 首登國際舞台，返臺勇奪中科季後賽聯盟冠軍與企業家精神獎",
      "status": "FRC 新秀元年",
      "heroImage": "./assets/images/season-2019.jpg",
      "gameOverview": "2019 DESTINATION: DEEP SPACE 以太空探索為主題，考驗沙塵暴視線遮蔽下的盲操能力、Hatch Panel / Cargo 取放與高台攀升。",
      "tbaSeasonUrl": "https://www.thebluealliance.com/team/7632/2019",
      "summary": "2019 年（民國 108 年）Team 7632 以新秀姿態首度遠征澳洲 Southern Cross Regional 累積海外實戰經驗，返臺後持續迭代改良，於中科 2019 FRC 季後賽勇奪聯盟冠軍與企業家精神獎，奠定後續連年奪牌的堅實基礎。",
      "specs": {
        "mechanical": [
          "穩健耐用的競賽底盤與 Hatch Panel / Cargo 取放機構",
          "建置安康高中創客實驗室基礎加工設備與操作規範",
          "以實作原型累積第一代機構設計圖資"
        ],
        "electrical": [
          "完成團隊首套符合 FIRST 規範之配電板與氣動系統建置",
          "建立安全斷電與接線除錯基礎指南",
          "培養首批學生電控維修骨幹"
        ],
        "programming": [
          "完成首套 Java WPILib 遙控與攝影機盲操回傳系統",
          "開啟隊內開源程式碼（FRCLibakrm_Lib）累積傳統",
          "留存第一屆技術簡報與新生教學資料"
        ]
      },
      "results": [
        {
          "event": "2019.08 中科 2019 FRC 季後賽（108.08）",
          "ranking": "聯盟冠軍",
          "awards": [
            {
              "name": "聯盟冠軍 + 企業家精神獎",
              "reason": "將澳洲首戰吸收的海外經驗轉化為實機改良，於國內季後賽一舉奪下聯盟冠軍與企業家精神獎。"
            }
          ]
        },
        {
          "event": "2019.03 FRC Southern Cross Regional（澳洲｜108.03）",
          "ranking": "FRC 新秀元年海外首戰完賽",
          "awards": [
            {
              "name": "首度踏上 FRC 國際區域賽舞台",
              "isMilestone": true,
              "reason": "從零打造首台工業級競賽機器人並完成海外遠征，開啟安康高中進軍國際 FRC 的起點。"
            }
          ]
        }
      ],
      "media": {
        "youtubeEmbedUrl": "",
        "youtubeChannelUrl": "https://www.youtube.com/@FRCTeam-7632",
        "githubUrl": "https://github.com/team7632/FRCLibakrm_Lib",
        "cadUrl": "",
        "notebookSummary": "珍貴的新秀元年海外出賽紀錄與開源函式庫起點。"
      }
    }
  ],

  // 完整 2019–2026（民國 108–115 年）FRC & FTC 歷年賽事戰績時間軸（共 18 筆，來自 2027 企劃書第 22 頁）
  competitionTimeline: [
    { date: "2026.08", rocDate: "115.08", type: "FRC", highlight: true, title: "FRC 雙北季後賽", titleEn: "FRC Taipei & New Taipei Off-Season", result: "🏆 聯盟冠軍、IMPACT 獎", resultEn: "🏆 Alliance Winner, FIRST Impact Award", seasonYear: "2026" },
    { date: "2026.04", rocDate: "115.04", type: "FRC", highlight: true, title: "FRC 休士頓冠軍賽", titleEn: "2026 FIRST Championship (Houston)", result: "🏆 Daly 分區前 8 強聯盟、團隊永續獎", resultEn: "🏆 Daly Division Top 8 Alliance, Team Sustainability Award", seasonYear: "2026" },
    { date: "2026.03", rocDate: "115.03", type: "FRC", highlight: true, title: "FRC 土耳其 Bosphorus 區賽", titleEn: "2026 FRC Bosphorus Regional (Turkey)", result: "🥇 聯盟冠軍、自動控制獎", resultEn: "🥇 Regional Winner, Autonomous Award", seasonYear: "2026" },
    { date: "2026.03", rocDate: "115.03", type: "FRC", highlight: false, title: "FRC 土耳其 Yeditepe 區賽", titleEn: "2026 FRC Yeditepe Regional (Turkey)", result: "🥈 聯盟亞軍、品質獎", resultEn: "🥈 Regional Finalist, Quality Award", seasonYear: "2026" },
    { date: "2026.01", rocDate: "115.01", type: "FTC", highlight: false, title: "FTC 臺灣區賽", titleEn: "2026 FTC Taiwan Championship", result: "🤝 FTC 最佳策略關係獎首席", resultEn: "🤝 Connect Award 1st Place", seasonYear: "2026" },
    { date: "2025.08", rocDate: "114.08", type: "FRC", highlight: true, title: "FRC 雙北季後賽", titleEn: "2025 FRC Taipei & New Taipei Off-Season", result: "🥇 聯盟冠軍、評審獎", resultEn: "🥇 Alliance Winner, Judges' Award", seasonYear: "2025" },
    { date: "2025.04", rocDate: "114.04", type: "FRC", highlight: true, title: "FRC 休士頓冠軍賽", titleEn: "2025 FIRST Championship (Houston)", result: "🏆 2025 冠軍賽唯一挺進聯盟賽的臺灣隊伍 · 臺灣首次於冠軍賽分區聯盟賽擔任隊長 · Hopper 分區聯盟第三名", resultEn: "🏆 Sole Taiwanese Team in Playoffs · First Taiwanese Division Playoff Alliance Captain · Hopper Division 3rd Place", seasonYear: "2025" },
    { date: "2025.03", rocDate: "114.03", type: "FRC", highlight: false, title: "FRC 夏威夷區域賽", titleEn: "2025 FRC Hawaii Regional", result: "💡 創新控制獎", resultEn: "💡 Innovation in Control Award", seasonYear: "2025" },
    { date: "2025.03", rocDate: "114.03", type: "FRC", highlight: true, title: "FRC 臺灣區域賽", titleEn: "2025 FRC Taiwan Regional", result: "🏆 工程啟發獎", resultEn: "🏆 Engineering Inspiration Award", seasonYear: "2025" },
    { date: "2025.01", rocDate: "114.01", type: "FTC", highlight: true, title: "FTC 臺灣區賽", titleEn: "2025 FTC Taiwan Championship", result: "💡 創意啟發次席", resultEn: "💡 Inspire Award 2nd Place", seasonYear: "2025" },
    { date: "2024.03", rocDate: "113.03", type: "FRC", highlight: false, title: "FRC 土耳其區域賽", titleEn: "2024 FRC Turkey Regional", result: "🥈 聯盟亞軍、品質獎", resultEn: "🥈 Regional Finalist, Quality Award", seasonYear: "2024" },
    { date: "2024.01", rocDate: "113.01", type: "FTC", highlight: true, title: "FTC 臺灣區賽", titleEn: "2024 FTC Taiwan Championship", result: "🥇 聯盟冠軍副隊長獎", resultEn: "🥇 Winning Alliance 1st Team Selected", seasonYear: "2024" },
    { date: "2023.03", rocDate: "112.03", type: "FRC", highlight: false, title: "FRC 夏威夷區域賽", titleEn: "2023 FRC Hawaii Regional", result: "🏅 入選 8 強聯盟", resultEn: "🏅 Playoff Top 8 Alliance", seasonYear: "2023" },
    { date: "2022.03", rocDate: "111.03", type: "FRC", highlight: true, title: "FRC 臺灣區域賽", titleEn: "2022 FRC Taiwan Regional", result: "🥈 聯盟亞軍、評審獎", resultEn: "🥈 Regional Finalist, Judges' Award", seasonYear: "2022" },
    { date: "2021.04", rocDate: "110.04", type: "FRC", highlight: false, title: "南科臺灣 FRC 模擬賽", titleEn: "2021 STSP Taiwan FRC Scrimmage", result: "🥇 聯盟冠軍", resultEn: "🥇 Alliance Winner", seasonYear: "2020-2021" },
    { date: "2020.11", rocDate: "109.11", type: "FRC", highlight: true, title: "FRC 科學園區臺中 5G 數位區域賽", titleEn: "2020 Taichung 5G Digital FRC Regional", result: "🥇 聯盟冠軍、工業設計獎", resultEn: "🥇 Alliance Winner, Industrial Design Award", seasonYear: "2020-2021" },
    { date: "2019.08", rocDate: "108.08", type: "FRC", highlight: true, title: "中科 2019 FRC 季後賽", titleEn: "2019 CTSP FRC Off-Season", result: "🥇 聯盟冠軍、企業家精神獎", resultEn: "🥇 Alliance Winner, Entrepreneurship Award", seasonYear: "2019" },
    { date: "2019.03", rocDate: "108.03", type: "FRC", highlight: false, title: "FRC 澳洲 Southern Cross 區域賽", titleEn: "2019 FRC Southern Cross Regional (Australia)", result: "🌏 FRC 新秀元年首度遠征海外區域賽完賽", resultEn: "🌏 Rookie Year International Regional Debut", seasonYear: "2019" }
  ],

  // 跨領域多元競賽榮譽摘要（來自 2027 企劃書第 23 頁）
  otherCompetitions: [
    {
      name: "PowerTech 青少年科技創作競賽",
      badge: "全國賽蟬聯六屆冠軍",
      highlights: [
        "102–108 學年 Remo-com 組全國賽蟬聯六屆冠軍；108 年 GOA 組冠軍並包辦前三名",
        "112–115 學年連續四屆榮獲新北市賽暨全國賽高中職全能組雙季軍"
      ]
    },
    {
      name: "全國高中生活科技競賽",
      badge: "菁英金獎 × 最佳創客獎",
      highlights: [
        "114 學年全國賽任務組「菁英金獎」、第三名與創意組第二名、Solid Edge 動畫精品",
        "115 學年全國賽任務組「最佳創客獎」；102–114 學年連年奪得新北市賽創作組雙特優"
      ]
    },
    {
      name: "MakeX、H2GP 氫能車與 BattleBOT",
      badge: "多元科技競技連年獲獎",
      highlights: [
        "113 學年 MakeX 世界賽聯盟冠軍（取得世界賽資格）",
        "115 學年 2026 H2GP 全國遙控氫能車大賽季軍；108–113 學年豐泰盃 BattleBOT 鈦獎（第一名）與亞軍"
      ]
    }
  ],

  // =========================================================================
  // 5. 領航與推廣（完整收錄 2020–2026 推廣、培訓與國際交流實績，最新在最上方）
  // =========================================================================
  events: [
    {
      "date": "2026-11",
      "year": "2026",
      "category": "領航總籌",
      "highlight": true,
      "title": "「新北市 AI × FRC 科技人才中心」於安康高中正式成立",
      "summary": "集結新北市政府教育局與產學夥伴支持，以安康高中為核心基地成立「新北市 AI × FRC 科技人才中心」，串聯跨校新手培訓、AI 邊緣運算教學、偏鄉科普營隊與企業 ESG 共創。",
      "images": [
        {
          "label": "「新北市 AI × FRC 科技人才中心」於安康高中正式成立",
          "url": "./assets/images/events/ev-2026-11-myb68sr8.jpg"
        },
        {
          "label": "「新北市 AI × FRC 科技人才中心」於安康高中正式成立",
          "url": "./assets/images/events/ev-2026-11-myb69o4k.jpg"
        }
      ],
      "linkUrl": "https://www.ntpc.edu.tw/home.jsp?id=d127e0ce0f4f407b&act=be4f48068b2b0031&dataserno=a046163168f5f9d815a33944e6e008aa",
      "linkLabel": "查看中心動態"
    },
    {
      "date": "2026-07",
      "year": "2026",
      "category": "廣播專訪",
      "highlight": true,
      "title": "國立教育廣播電台《適性幸福學》專訪",
      "summary": "接受國立教育廣播電台《適性幸福學》節目（主持人：季潔）專訪，分享團隊的競賽經驗與 STEM 教育推廣歷程。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "前往官方粉專回顧"
    },
    {
      "date": "2026-07",
      "year": "2026",
      "category": "公益志工",
      "highlight": false,
      "title": "金樹慈善基金會「你捐血 我捐助」志工活動",
      "summary": "響應金樹慈善基金會發起的「你捐血，我捐助」活動，擔任志工協助現場引導與資料登錄。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "前往 IG 活動紀錄"
    },
    {
      "date": "2026-06",
      "year": "2026",
      "category": "創客展覽",
      "highlight": false,
      "title": "2026 新北創客祭—仲夏光音漫遊",
      "summary": "參與「2026 新北創客祭—仲夏光音漫遊」，於現場展出團隊作品「金剛大樂隊」。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看活動紀錄"
    },
    {
      "date": "2026-05",
      "year": "2026",
      "category": "科普推廣",
      "highlight": false,
      "title": "新北市教育局家庭創客日",
      "summary": "配合新北市教育局舉辦家庭創客日，帶領小朋友認識「鱟」的生態保育主題，透過製作「鱟」車、真空成型與焊接實作學習科技與環境保育。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看活動花絮"
    },
    {
      "date": "2026-04",
      "year": "2026",
      "category": "榮耀授旗",
      "highlight": true,
      "title": "2026 FRC 休士頓世界決賽授旗儀式",
      "summary": "新北市政府舉辦「2026 FRC 休士頓世界決賽授旗儀式」，由市長侯友宜親自授旗，並由隊長陳羽婕代表團隊受旗。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看授旗與遠征紀錄"
    },
    {
      "date": "2025-12",
      "year": "2025",
      "category": "國際交流",
      "highlight": false,
      "title": "接待荷蘭姊妹校「康丁斯基學院」到訪",
      "summary": "接待荷蘭姊妹校「康丁斯基學院」蒞校參訪，於現場介紹 FRC 機器人並分享團隊的 STEM 推廣成果。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "前往 IG 紀錄"
    },
    {
      "date": "2025-12",
      "year": "2025",
      "category": "技術發表",
      "highlight": true,
      "title": "「AI x Robotics 多模態機器人」研討會發表",
      "summary": "受益登科技邀請，發表專題：「以 FRC 驅動 AI：從 Orin Nano 看高中機器人教育的無限可能」。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看發表紀錄"
    },
    {
      "date": "2025-11",
      "year": "2025",
      "category": "創客展覽",
      "highlight": false,
      "title": "2025 Maker Faire Taipei",
      "summary": "與育秀教育基金會攜手合作，於 2025 Maker Faire Taipei 現場舉辦遙控「鱟」車互動體驗活動。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "查看攤位回顧"
    },
    {
      "date": "2025-09",
      "year": "2025",
      "category": "媒體合作",
      "highlight": false,
      "title": "贊助商昇恆昌 30 週年形象影片拍攝",
      "summary": "受邀參與贊助商昇恆昌 30 週年形象影片拍攝，記錄團隊在創客實驗室研發與實作的日常點滴。",
      "images": [],
      "linkUrl": "https://www.youtube.com/@FRCTeam-7632",
      "linkLabel": "前往官方影音頻道"
    },
    {
      "date": "2025-08",
      "year": "2025",
      "category": "夏令營",
      "highlight": false,
      "title": "Nerf 小砲車夏令營",
      "summary": "與育秀教育基金會合辦 Nerf 小砲車夏令營，帶領學員從焊接到組裝親手完成專屬作品，激發創造力與實作能力。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看營隊回顧"
    },
    {
      "date": "2025-07",
      "year": "2025",
      "category": "國際交流",
      "highlight": false,
      "title": "Team 972 Mentor 毛老師到校參訪",
      "summary": "邀請國際隊伍 Team 972 指導教練（Mentor）毛老師到校交流，針對機器人架構與團隊經營分享寶貴經驗。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "查看交流紀實"
    },
    {
      "date": "2025-06",
      "year": "2025",
      "category": "科普推廣",
      "highlight": false,
      "title": "世界環境日與國際鱟保育日創客活動",
      "summary": "響應世界環境日與國際鱟保育日，帶領小朋友認識活化石「鱟」，透過製作「鱟」車、真空成型與焊接實作結合科技與環境保育觀念。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看活動紀錄"
    },
    {
      "date": "2025-02",
      "year": "2025",
      "category": "科普推廣",
      "highlight": false,
      "title": "青少年圖書館小砲車教學工作坊",
      "summary": "前往青少年圖書館帶領小朋友組裝團隊自製的小砲車，推廣動手實作的樂趣。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "查看工作坊花絮"
    },
    {
      "date": "2024-11",
      "year": "2024",
      "category": "創客展覽",
      "highlight": false,
      "title": "2024 Maker Faire 親子共遊攤位",
      "summary": "參與 Maker Faire 活動吸引許多親子體驗小砲車與 FRC 機器人互動，讓更多家長與孩童認識機器人工程魅力。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看活動紀錄"
    },
    {
      "date": "2024-10",
      "year": "2024",
      "category": "公益互動",
      "highlight": true,
      "title": "世界腦麻日松菸科技闖關擺攤",
      "summary": "響應世界腦麻日於松山文創園區設攤，結合 FRC 與 MakeX 設計科技闖關活動，邀請社會大眾一同參與互動。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看公益活動紀錄"
    },
    {
      "date": "2024-09",
      "year": "2024",
      "category": "隊伍培訓",
      "highlight": false,
      "title": "錦和高中新手培訓",
      "summary": "協助錦和高中辦理 FRC 新手培訓，分享機構組裝與基礎電控的實戰經驗。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "查看培訓紀錄"
    },
    {
      "date": "2024-06",
      "year": "2024",
      "category": "社團授證",
      "highlight": true,
      "title": "正式成為台北亞聯扶少團",
      "summary": "正式授證成為台北亞聯扶少團並於現場展示機器人與實績，感謝扶輪社的支持陪伴我們邁向更高目標。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看授證典禮紀錄"
    },
    {
      "date": "2024-02",
      "year": "2024",
      "category": "榮耀授旗",
      "highlight": false,
      "title": "代表十校選手登台受旗",
      "summary": "代表新北市十校選手登台受旗並接受教育局長勉勵，正式啟程迎戰區域賽與總決賽！",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看授旗花絮"
    },
    {
      "date": "2023-09",
      "year": "2023",
      "category": "聯合培訓",
      "highlight": false,
      "title": "四校聯合新手培訓營",
      "summary": "籌辦四校聯合新手培訓營，帶領樹林、三民、泰山與中和高中學生一同學習成長。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看培訓回顧"
    },
    {
      "date": "2023-01",
      "year": "2023",
      "category": "國際交流",
      "highlight": true,
      "title": "跨國線上交流（FRC 5665 / 8153 / 6083 / 6014 / 8058 / FTC 22596）",
      "summary": "與五支國際 FRC 隊伍及 FTC 22596 進行線上技術交流，跨國切磋機構策略與團隊經營經驗。",
      "images": [],
      "linkUrl": "https://www.instagram.com/frc_team_7632/",
      "linkLabel": "查看交流紀錄"
    },
    {
      "date": "2022-08",
      "year": "2022",
      "category": "隊伍培訓",
      "highlight": false,
      "title": "安康新生暨「石碇高中」聯合新手培訓營",
      "summary": "辦理暑期聯合新手培訓營，帶領安康新生與新創隊伍石碇高中共同學習 FRC 基礎機構與控制。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看培訓紀錄"
    },
    {
      "date": "2020-11",
      "year": "2020",
      "category": "文化跨界展覽",
      "highlight": true,
      "title": "受邀於國立故宮博物院展出「底盤式投壺機器人」",
      "summary": "結合傳統文化與現代機器人工程，受邀至國立故宮博物院現場展出團隊自製底盤式投壺機器人。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "前往官方粉專回顧"
    },
    {
      "date": "2020-10",
      "year": "2020",
      "category": "領航總籌",
      "highlight": true,
      "title": "獲選新北市 FRC 扎根計畫總籌學校（統籌 7 校、主辦 8 場聯訓）",
      "summary": "擔任新北市 FRC 扎根計畫總籌學校，統籌 7 所高中並主辦 8 場聯合培訓，協助籌備 2022 FRC 臺灣區域賽。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看領航歷程"
    },
    {
      "date": "2020-08",
      "year": "2020",
      "category": "創客展覽",
      "highlight": false,
      "title": "新北創客季展出團隊自製「AI 空氣曲棍球」",
      "summary": "於新北創客季現場展示團隊自主研發之 AI 空氣曲棍球對戰裝置，吸引大小朋友熱烈體驗。",
      "images": [],
      "linkUrl": "https://www.facebook.com/FRCTeam7632/",
      "linkLabel": "查看展出紀錄"
    }
  ],

  // 7632 與國際接軌交流名單（來自 2027 企劃書第 17 頁）
  internationalExchanges: [
    "休士頓世錦賽 FRC 118（Robonauts）技術交流",
    "日本滋賀縣近江兄弟社高等學校蒞校參訪",
    "韓國大邱教育廳代表團參訪",
    "泰國教師團參訪交流",
    "荷蘭姊妹校「康丁斯基學院」到訪交流",
    "FRC Team 972 Mentor & FRC 4270 深度交流",
    "日本教授 Leon 蒞校技術交流",
    "夏威夷大學（University of Hawaiʻi）參訪",
    "土耳其與夏威夷雙區域賽跨國聯盟交流"
  ],

  // =========================================================================
  // 5.5 開源技術與培訓教材（對標 Team 254 /resources/ 精神，展示技術影響力）
  // =========================================================================
  openResources: [
    {
      tag: "OPEN SOURCE CODE",
      icon: "fa-brands fa-github",
      title: "FRCLibakrm_Lib 團隊開源函式庫",
      desc: "公開團隊累積之 Java / WPILib 控制模組、底盤架構與常用工具程式碼，供國內外新創隊伍學習與二次開發。",
      ctaText: "前往 GitHub 瀏覽",
      url: "https://github.com/team7632/FRCLibakrm_Lib"
    },
    {
      tag: "AI × ROBOTICS TALK",
      icon: "fa-solid fa-microchip",
      title: "以 FRC 驅動 AI：Orin Nano 教育專題",
      desc: "2025.12 受邀於「AI x Robotics 多模態機器人」研討會發表，分享高中生如何以 Jetson Orin Nano 實踐邊緣 AI 視覺定位。",
      ctaText: "瀏覽研討會與技術動態",
      url: "https://www.facebook.com/FRCTeam7632/"
    },
    {
      tag: "ROOKIE TRAINING",
      icon: "fa-solid fa-graduation-cap",
      title: "新北市跨校 FRC 新手培訓課程",
      desc: "集結四校聯合培訓與錦和高中輔導經驗，涵蓋機構組裝、電控配線安全與基礎程式實作，現已整合至科技人才中心運作。",
      ctaText: "洽詢友校交流與教材合作",
      url: "#csr"
    }
  ],

  // =========================================================================
  // 6. 贊助商、FlyingV 募資專案與三階回饋方案（支援按年度歸檔＋募資狀態開關）
  // =========================================================================
  sponsors: {
    // 2027 臺灣暨荷蘭區域賽正式募款預算概覽（來自 2027 企劃書第 18 頁）
    fundraising2027: {
      title: "2027 臺灣暨荷蘭區域賽遠征募款計畫",
      subtitle: "2027 年 3 月挑戰「台灣區域賽」與「荷蘭區域賽」，力拚重返美國休士頓世界冠軍賽！",
      totalBudget: "NT$ 3,900,000",
      shortfall: "約 NT$ 1,500,000",
      shortfallNote: "依 2027 募款企劃書估算",
      deadline: "目標 2027 年 2 月中旬前募齊",
      scholarshipHighlight: "不讓經費成為阻礙夢想的高牆—優先補助 3 位清寒學子（每人 NT$ 12 萬）全額出國圓夢，落實 SDG 10 減少不平等。",
      items: [
        { label: "旅費（含 3 位清寒學子補助）", amount: "NT$ 2,400,000", pct: "61.5%", desc: "約 20 位師生海外區域賽交通食宿，優先全額支持 3 名清寒學生圓夢。" },
        { label: "材料與設備維護費", amount: "NT$ 800,000", pct: "20.5%", desc: "鋁管／碳纖板／PC 板、SDS MK5N 底盤、馬達減速箱、感測器、氣動零件與備料。" },
        { label: "雙區域賽報名費", amount: "NT$ 400,000", pct: "10.3%", desc: "2027 臺灣區域賽與荷蘭區域賽兩場官方 FRC 隊伍註冊費。" },
        { label: "跨國機器人運費", amount: "NT$ 200,000", pct: "5.1%", desc: "機器人與工具空運貨箱運輸、當地貨車與 ATA 貨物通關證費用。" },
        { label: "印刷與臺灣推廣宣傳費", amount: "NT$ 100,000", pct: "2.6%", desc: "PIT 展架、隊徽徽章、國際交流紀念品、隊服與臺灣文化宣傳品。" }
      ]
    },
    // 學校公庫正式匯款專戶（來自 2027 企劃書第 21 頁；僅保留官方信箱聯繫）
    bankAccount: {
      accountName: "新北市立安康高級中學保管金專戶",
      bankName: "台灣銀行板橋分行",
      bankCode: "004",
      branchCode: "0277",
      schoolCode: "13122",
      accountNumber: "93018202700415",
      memo: "FRC贊助"
    },
    crowdfunding: {
      // 募資區塊狀態："active"（募資進行中）| "completed"（已達標圓滿結案）| "hidden"（暫時隱藏）
      status: "completed",
      year: "2026",
      projectId: "37074",
      badgeText: "2026 募資圓滿達標 242%",
      title: "2026 世界錦標賽征戰募資計畫（已圓滿結案）",
      titleEn: "2026 FIRST Championship Crowdfunding (Completed)",
      raisedText: "NT$ 72,800",
      goalText: "目標 NT$ 30,000",
      progressPercent: 100,
      url: "https://www.flyingv.cc/projects/37074",
      summaryNote: "感謝社會大眾與校友支持！2026 募資已順利達標並全數投入休士頓世錦賽與推廣任務；2027 賽季現正開放企業與個人贊助洽詢。",
      breakdown: [
        { pct: "45%", title: "競賽機器人研發與零件", desc: "SDS MK5N 向量輪模組、無刷馬達、Orin Nano 視覺運算模組與 CNC 鋁件加工。" },
        { pct: "35%", title: "國際賽報名與跨國物流", desc: "休士頓世界冠軍賽註冊費，以及機器人空運貨箱的跨國運輸費用。" },
        { pct: "20%", title: "偏鄉與校園 STEM 推廣", desc: "國中小創客工作坊教具製作，以及開源技術教學資源編撰。" }
      ]
    },
    // 依年度管理贊助商（最新年度放最上方；每年開新賽季只需新增一個年度區塊，去年自動歸檔保留）
    byYear: [
      {
        "year": "2027",
        "label": "2027 賽季（最新）",
        "statusNote": "2027 新賽季現正開放企業技術合作、設備加工與經費贊助洽詢",
        "recruiting": true,
        "tiers": [
          {
            "tierName": "教育指導與主辦單位",
            "tierNameEn": "Educational Guidance & Host",
            "items": [
              {
                "name": "新北市政府教育局",
                "nameEn": "New Taipei City Education Dept.",
                "category": "教育指導單位",
                "url": "https://www.ntpc.edu.tw/",
                "logoUrl": ""
              },
              {
                "name": "新北市立安康高級中學",
                "nameEn": "An Kang High School",
                "category": "主辦學校與人才中心基地",
                "url": "https://www.akhs.ntpc.edu.tw/",
                "logoUrl": ""
              }
            ]
          },
          {
            "tierName": "2027 企業與技術贊助夥伴",
            "tierNameEn": "2027 Corporate & Technology Partners",
            "items": [
              {
                "name": "誠摯邀請成為 2027 賽季贊助夥伴",
                "nameEn": "Become Our 2027 Season Sponsor",
                "category": "冠名夥伴・機身曝光・夢想支持熱烈招募中",
                "url": "#sponsor-contact-box",
                "logoUrl": "",
                "isRecruitingSlot": true
              }
            ]
          }
        ]
      },
      {
        "year": "2026",
        "label": "2026 賽季",
        "statusNote": "感謝所有支持 Team 7632 遠征土耳其雙區域賽與美國休士頓世界冠軍賽的產官學夥伴",
        "recruiting": false,
        "tiers": [
          {
            "tierName": "教育指導單位",
            "tierNameEn": "Educational Guidance",
            "items": [
              {
                "name": "新北市政府教育局",
                "nameEn": "New Taipei City Education Dept.",
                "category": "教育指導單位",
                "url": "https://www.ntpc.edu.tw/",
                "logoUrl": "./assets/images/sponsors/2026-new-taipei-city-education-dept.png"
              },
              {
                "name": "新北市立安康高級中學",
                "nameEn": "An Kang High School",
                "category": "主辦學校與基地",
                "url": "https://www.akhs.ntpc.edu.tw/",
                "logoUrl": "./assets/images/sponsors/2026-an-kang-high-school.png"
              }
            ]
          },
          {
            "tierName": "科技企業與工程夥伴",
            "tierNameEn": "Technology & Corporate Sponsors",
            "items": [
              {
                "name": "ONLOGIC",
                "nameEn": "Industrial PC & Edge Computing",
                "category": "工業電腦與邊緣運算",
                "url": "https://www.onlogic.com/",
                "logoUrl": "./assets/images/sponsors/2026-industrial-pc-edge-computing.png"
              },
              {
                "name": "ZEBRA 斑馬科技",
                "nameEn": "ZEBRA Technologies",
                "category": "自動化識別與感測",
                "url": "https://www.zebra.com/",
                "logoUrl": "./assets/images/sponsors/2026-zebra-technologies.png"
              },
              {
                "name": "SMC 臺灣速睦喜",
                "nameEn": "SMC Taiwan",
                "category": "氣動元件與工程支援",
                "url": "https://www.smc.com.tw/",
                "logoUrl": "./assets/images/sponsors/2026-smc-taiwan.png"
              },
              {
                "name": "unitech 精聯電子",
                "nameEn": "unitech Electronics",
                "category": "工業行動電腦",
                "url": "https://www.ute.com/",
                "logoUrl": "./assets/images/sponsors/2026-unitech-electronics.png"
              }
            ]
          },
          {
            "tierName": "企業公益、基金會與地方社團支持",
            "tierNameEn": "Philanthropy, Foundations & Civic Partners",
            "items": [
              {
                "name": "昇恆昌 Everrich",
                "nameEn": "Everrich Duty Free",
                "category": "企業公益與國際旅運",
                "url": "https://www.everrich-group.com/",
                "logoUrl": "./assets/images/sponsors/2026-everrich-duty-free.png"
              },
              {
                "name": "遠雄文教公益基金會",
                "nameEn": "Farglory Foundation",
                "category": "公益教育基金",
                "url": "https://www.farglory.org.tw/",
                "logoUrl": "./assets/images/sponsors/2026-farglory-foundation.png"
              },
              {
                "name": "新店太平宮",
                "nameEn": "Xindian Taiping Temple",
                "category": "地方宮廟公益支持",
                "url": "#",
                "logoUrl": ""
              },
              {
                "name": "艋舺龍山寺",
                "nameEn": "Bangka Lungshan Temple",
                "category": "地方宮廟公益支持",
                "url": "https://www.lungshan.org.tw/",
                "logoUrl": ""
              },
              {
                "name": "台北亞聯扶輪社",
                "nameEn": "Rotary Club of Taipei Yalian",
                "category": "國際社團公益支持",
                "url": "#",
                "logoUrl": ""
              }
            ]
          }
        ]
      }
    ],
    // 企業決策關鍵資訊：正式收據／抵稅核銷說明 ＋ 學生培育成果（對標 Team 254 /sponsorus/）
    trustHighlights: {
      receiptTitle: "捐款收據、抵稅核銷與合作透明度說明",
      receiptPoints: [
        "可配合企業會計與公關流程，透過「新北市立安康高級中學保管金專戶」開立公立學校正式捐款收據；依《所得稅法》第 36 條規定，捐贈公立學校得全額列報當年度費用（不受一般公益捐贈 10% 上限限制，實際抵稅依相關稅法規定辦理）。",
        "除經費贊助外，亦歡迎「實物贊助」（CNC 鋁件加工、感測器、AI 運算板、工具耗材與軟體授權），同樣列入官網、賽場 PIT 背板與機身感謝露出。",
        "所有 CSR / ESG 合作專案於結案後均交付量化數據報告書（PDF）與高解析影音素材，方便直接納入企業年度永續報告書。"
      ],
      outcomesTitle: "人才培育與跨界成長成果",
      outcomesDesc: "在 FRC 7632，學生不只是打造一台機器人，更在高強度六週專案中養成真實科技業所需的系統工程、英文簡報與團隊協作能力：",
      outcomesPoints: [
        "連續於 2025、2026 站上美國休士頓世界冠軍賽舞台，與全球頂尖高校同場競技並擔任分區聯盟隊長。",
        "從 FTC 奠基到 FRC 國際賽實戰，培育橫跨機械、電機、資訊、AI 視覺與專案管理的跨領域高中人才。",
        "畢業學長姐持續錄取國內外頂尖理工與設計校系，並回校擔任 Mentor 傳承技術，形成正向永續循環。"
      ]
    },
    packages: [
      {
        name: "十萬以上｜冠名與主視覺夥伴",
        nameEn: "TIER 1 · MAJOR PARTNER",
        amount: "NT$ 100,000+",
        featured: true,
        benefits: [
          "包含五萬～十萬層級所有回饋項目（感謝狀、隊服小物、贊助牆、社群影片、機身 LOGO）",
          "隊服（背部）企業 LOGO 印製（隨隊出席國內外賽場與社區服務）",
          "贊助總金額最高者獨享「隊服（胸前）黃金主視覺 LOGO」",
          "賽後媒體新聞稿正式列名致謝（現金或等值材料／設備／軟體皆可）"
        ]
      },
      {
        name: "五萬～十萬｜機身曝光與技術夥伴",
        nameEn: "TIER 2 · ROBOT LOGO PARTNER",
        amount: "NT$ 50,000 – 100,000",
        featured: false,
        benefits: [
          "包含一萬～五萬層級所有回饋項目（感謝狀、隊服小物、贊助牆、社群影片）",
          "競賽機器人機身企業 LOGO 貼紙（官方國際賽直播累積曝光破萬人次）",
          "歡迎提供 CNC 鋁件加工、馬達感測器、AI 運算板或軟體授權實物贊助"
        ]
      },
      {
        name: "一萬～五萬｜夢想支持夥伴",
        nameEn: "TIER 3 · SUPPORTER",
        amount: "NT$ 10,000 – 50,000",
        featured: false,
        benefits: [
          "校方正式感謝狀與團隊限量隊服小物致贈",
          "列名於安康高中 FRC 教室外主要廊道贊助牆與賽場 PIT 區大型背板",
          "Facebook 粉絲專頁與 Instagram 宣傳影片片頭／片尾企業 LOGO 露出"
        ]
      }
    ]
  },

  // =========================================================================
  // 6.5 企業 CSR / ESG 永續教育合作（對應 csr_esg.md）
  //     提示：請將 impactMetrics 中的 XXX+ / XX 替換為團隊實際歷年統計數字
  // =========================================================================
  csr: {
    eyebrow: "CORPORATE CO-CREATION · CSR / ESG",
    title: "企業共創｜攜手實踐 CSR × 科技教育永續",
    subtitle: "除了培育場上的頂尖選手，我們更致力於將機器人與 AI 資源擴散至校園與社區。誠摯邀請企業夥伴加入，透過合辦 STEM 營隊、偏鄉推廣或工程師志工參與，將您的企業資源轉化為可量化的 ESG 社會影響力（S），與我們一同培育下一代科技人才。",
    primaryCtaText: "線上閱覽 2027 合作與募款企劃書",
    secondaryCtaText: "預約企業共創諮詢",
    sdgs: [
      {
        code: "SDG 4",
        title: "優質教育",
        titleEn: "Quality Education",
        color: "#C5192D",
        icon: "fa-book-open-reader",
        desc: "推動 AI 與 FRC 機器人實作教育，縮小城鄉科技學習落差。"
      },
      {
        code: "SDG 5",
        title: "性別平權",
        titleEn: "Gender Equality",
        color: "#FF3A21",
        icon: "fa-venus-mars",
        desc: "鼓勵女學生參與 STEM 領域，培育多元科技人才。"
      },
      {
        code: "SDG 10",
        title: "減少不平等",
        titleEn: "Reduced Inequalities",
        color: "#DD1367",
        icon: "fa-hands-holding-child",
        desc: "提供偏鄉及經濟弱勢學子免費或補助之營隊參與名額。"
      }
    ],
    // 依據 2023–2026 共 20 筆領航與推廣實績統計（日後若結算累計人次或志工時數可直接替換）
    impactMetrics: [
      { value: "50+ 場", label: "公開科普推廣、創客展覽、營隊與公益交流實績", icon: "fa-calendar-check" },
      { value: "13+ 所／隊", label: "輔導之國內高中友校與跨國 FRC／FTC 交流夥伴", icon: "fa-school" },
      { value: "10+ 年", label: "自 2015 年起持續深耕新北 FRC 領航與 STEM 教育", icon: "fa-seedling" },
      { value: "90%+", label: "學員課程滿意度與對 STEM 領域之興趣提升率", icon: "fa-chart-line" }
    ],
    packages: [
      {
        code: "方案 A",
        name: "聯合主辦 STEM 營隊",
        nameEn: "Co-Hosted STEM Camp",
        icon: "fa-campground",
        featured: true,
        core: "企業冠名贊助並支持弱勢／偏鄉學童名額，由團隊與「新北市 AI × FRC 科技人才中心」負責課程設計、師資與執行。",
        kpi: "受惠學童人次、偏鄉／弱勢比例、前後測影響力分析報告、聯名新聞稿與社群曝光。",
        audience: "希望快速產出年度教育公益績效的企業。"
      },
      {
        code: "方案 B",
        name: "企業志工共創日",
        nameEn: "Corporate Volunteer Day",
        icon: "fa-people-carry-box",
        featured: false,
        core: "邀請企業工程師或員工擔任營隊一日講師、助教、評審或職涯分享者，實際與學生互動交流。",
        kpi: "企業志工參與人數與總時數、員工凝聚力與社會參與紀錄。",
        audience: "注重員工志工 KPI、福委會活動的科技與製造業。"
      },
      {
        code: "方案 C",
        name: "人才中心設備與長期贊助",
        nameEn: "Talent Center & Long-Term Sponsorship",
        icon: "fa-microchip",
        featured: false,
        core: "共同支持「新北市 AI × FRC 科技人才中心」之設備建置、加工耗材或年度團隊運作。",
        kpi: "中心設備冠名感謝牌、年度成果報告書致謝、長期人才培育夥伴品牌形象。",
        audience: "希望建立長期產學關係、布局未來科技人才的企業。"
      }
    ],
    deliverables: [
      {
        no: "01",
        icon: "fa-file-contract",
        title: "ESG 數據結案報告書（PDF）",
        desc: "涵蓋總受惠人次、學校數、偏鄉／女學生比例、企業志工總時數，方便直接納入年度永續報告書。"
      },
      {
        no: "02",
        icon: "fa-chart-column",
        title: "學習成效分析",
        desc: "提供營隊前後測問卷統計圖表，量化呈現學員滿意度與科技興趣提升幅度。"
      },
      {
        no: "03",
        icon: "fa-clapperboard",
        title: "影像與公關素材",
        desc: "交付活動高解析精選照片與精華紀錄短片，支援企業內部刊物與對外社群宣傳。"
      },
      {
        no: "04",
        icon: "fa-award",
        title: "感謝狀與聯名曝光",
        desc: "致贈校方正式感謝狀，並於官網夥伴牆展示及發布官方社群聯名感謝貼文。"
      }
    ],
    process: [
      { step: "01", title: "初步諮詢與需求對焦", desc: "確認目標對象、預算規模與期望達成的 ESG / KPI 指標。" },
      { step: "02", title: "客製化企劃與簽署 MOU", desc: "提供專屬合作計畫書並確認雙方權益、時程與分工。" },
      { step: "03", title: "專案共同執行與志工參與", desc: "辦理 STEM 營隊、工程師講座或人才中心設備建置。" },
      { step: "04", title: "結案報告交付與數據回饋", desc: "提供完整影響力數據報告（PDF）、前後測分析與影音素材。" }
    ],
    footerCta: {
      title: "準備好與我們一起創造下一個科技教育的影響力了嗎？",
      desc: "歡迎聯絡我們，索取完整版《2027 企業 CSR / ESG 永續教育合作企劃書》，或預約 15 分鐘線上說明會。"
    }
  },

  // =========================================================================
  // 7. 加入我們（新生招募、四組興趣對照、FAQ 與業師招募）
  // =========================================================================
  join: {
    // 招募狀態開關：每年 8 月開放報名時改為 true 並於 site.contact.joinFormUrl 填入表單連結；非招募期設為 false 避免死連結
    isRecruitingOpen: false,
    statusBadge: "每年 8 月開放安康高中新生招募（歡迎不限背景與零基礎加入）",
    closedNoticeTitle: "目前為賽季備戰期｜預計每年 8 月高一新生報到後開放線上報名",
    closedNoticeDesc: "想搶先收到下屆新生招生說明會與 8 月暑期培訓營通知？歡迎先追蹤官方 Instagram，或直接來信洽詢！",
    headline: "不需要先會寫程式或開機台，只要你有「做到最好」的熱情",
    intro: "無論你是零基礎、不限文理組，或想挑戰硬派工程的女同學，FRC Team 7632 採行學長姐手把手傳承制度，從零帶你投入 Solid Edge / NX CAM / Onshape 3D 建模加工、CNC 鋁件製造、Java AI 視覺、賽場雙人操駕或國際英文簡報與品牌公關。",
    deptFitHints: {
      mech: "如果你喜歡動手組裝、3D 建模或操作 CNC 與雷射切割機台，想親手把設計圖變成 50 公斤比賽機器人，這組就是你的舞台！",
      ctrl: "如果你對賽場雙人操駕、電控配線、感測器調校與現場戰術決策有興趣，喜歡擔任機器人最可靠的神經中樞與駕駛核心，歡迎加入操控組！",
      prog: "如果你對寫程式、AI 視覺辨識或自動駕駛有熱情，想讓機器人在賽場自己精準得分，程式組從零帶你寫 Java！",
      pr: "如果你喜歡攝影剪輯、平面設計、募資企劃、英文簡報或帶小朋友玩科普營隊，公關組讓你站上國際評審舞台！"
    },
    // 雙賽制培育進階路徑（FTC -> FRC -> 科技人才中心助教）
    pathway: [
      {
        stage: "STAGE 01｜奠基實戰",
        badge: "FTC 臺灣區賽",
        title: "從零上手機器人開發與賽場默契",
        desc: "新生透過校內培訓與 FTC（FIRST Tech Challenge）實戰，快速掌握結構組裝、基礎電控與程式邏輯（本隊 2024–2026 連續奪得聯盟冠軍副隊長、創意啟發次席、最佳策略關係獎首席）。"
      },
      {
        stage: "STAGE 02｜世界競技",
        badge: "FRC Team 7632",
        title: "六週高強度造機與國際區域賽／世錦賽",
        desc: "進階投入 50 公斤級工業規格 FRC 機器人研發，駕馭 SDS MK5N 向量輪、Jetson Orin Nano AI 視覺與全英文評審簡報，代表臺灣遠征土耳其、夏威夷與休士頓世界冠軍賽。"
      },
      {
        stage: "STAGE 03｜領航傳承",
        badge: "AI × FRC 科技人才中心",
        title: "成為講師、幹部與 STEM 教育推手",
        desc: "高年級與校友化身幹部與培訓助教，帶領學弟妹、輔導新北友校新創隊伍，並主導國中小 STEM 創客營隊與企業共創工作坊。"
      }
    ],
    timeline: [
      { period: "每年 8 月", title: "新生招募宣傳期", desc: "高一新生報到後展開社團宣傳、實體攤位展示與學長姐一對一諮詢。" },
      { period: "8 月開學前", title: "新生培訓營（4 大模組）", desc: "從零實作「底盤組裝教學、程式控制教學、基本配電教學、操控測試」四大核心基礎。" },
      { period: "9 月 – 12 月", title: "FRC 增能培訓", desc: "投入機器人進階設計、金屬加工實作工作坊、外部研習與 FTC／季外賽實戰練兵。" },
      { period: "1 月 – 4 月正賽", title: "放學實作（18:00–21:00）與國際賽", desc: "平日放學 18:00–21:00 固定於創客基地實作，1–2 月投入六週造機衝刺，3–4 月代表臺灣出征區域賽與世錦賽！" }
    ],
    mentorCallout: {
      badge: "ALUMNI & MENTORS · 永續傳承",
      title: "畢業校友回娘家 × 業界工程師 Mentor 招募",
      desc: "除了安康高中新生，我們也誠摯歡迎歷屆畢業學長姐回校傳承，以及科技業、製造業工程師擔任技術業師（Solid Edge / NX CAM / CNC 加工、Java / WPILib、Jetson AI 視覺、英文簡報與專案管理），陪伴高中生走得更遠。"
    },
    faqs: [
      {
        q: "完全沒有機器人、程式或機械基礎可以加入嗎？",
        a: "完全可以！開學前 8 月的新生培訓營就從「底盤組裝、程式控制、基本配電、操控測試」四大基礎教起，絕大多數隊員都是進安康高中後才從零開始學習。"
      },
      {
        q: "平常練習時間為何？會不會影響學校課業？",
        a: "團隊平日課後練習時間為 18:00–21:00（段考前會安排課業緩衝讓同學專心備考），僅在 1–2 月六週造機期依進度調整週末實作；團隊非常重視時間管理與學業平衡。"
      },
      {
        q: "我不擅長理工操作，但喜歡設計、攝影、募資企劃或英文簡報，適合加入嗎？",
        a: "非常歡迎！公關組負責團隊品牌、隊服與維修站視覺、募資企劃、Impact / 永續獎全英文評審簡報與社區科普工作坊，是我們連年在國際賽奪獎的核心戰力。"
      },
      {
        q: "加入團隊需要負擔高額費用嗎？",
        a: "日常機具與材料主要由新北市教育局、學校計畫與企業贊助支持；出國賽事亦透過企業贊助、群眾募資與補助大幅減輕負擔，並設有「清寒學子出國圓夢補助機制」，不讓經費成為阻礙夢想的高牆，所有細節都會在說明會透明向家長說明。"
      },
      {
        q: "參加 FRC 對高中「學習歷程檔案」與大學升學有幫助嗎？",
        a: "非常有幫助！在團隊累積的六週工程筆記、真實除錯數據、開源程式碼、跨國賽場表現與全英文評審簡報，正是大學申請入學與特殊選才最具鑑別度的實戰素材；歷屆學長姐也持續錄取國內外頂尖理工與設計校系。"
      },
      {
        q: "招生對象有哪些？女同學適合加入工程組別嗎？",
        a: "本隊以安康高中部高一新生為主（若高二同學對特定領域有高度熱忱，亦歡迎於招募期來信詢問）。團隊高度重視多元參與（SDG 5），女同學在機構、電控、程式、公關與隊長等核心位置皆表現亮眼，歡迎所有懷抱熱情的同學加入！"
      }
    ]
  }
};
