export interface QuizQuestion {
  id: number;
  category: 'CONST' | 'FED' | 'MH_PUNE' | 'WORDS';
  questionEn: string;
  questionHi: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  correctLetter: 'A' | 'B' | 'C' | 'D';
  source: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    "id": 1,
    "category": "WORDS",
    "questionEn": "What is the English meaning of the Federation Sutra 'Samgachhadhvam Samvadadhvam Samvo Manasi Janatam'?",
    "questionHi": "फेडरेशन सूत्र 'संगच्छध्वं संवदध्वं सं वो मनांसि जानताम्' का अंग्रेजी अर्थ क्या है?",
    "options": [
      "Eat Well, Sleep Well, Work Alone",
      "Study Hard, Save Money, Retire Early",
      "Walk Together, Talk Together, Act With One Mind",
      "Speak Softly, Move Fast, Win Always"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about & Constitution"
  },
  {
    "id": 2,
    "category": "MH_PUNE",
    "questionEn": "Which JSGIF Region leads the entire Federation in total number of active groups (83 groups)?",
    "questionHi": "पूरे फेडरेशन में कुल सक्रिय ग्रुप्स की संख्या (83 ग्रुप्स) में कौन-सा JSGIF रीजन सबसे आगे है?",
    "options": [
      "Northern Region",
      "Gujarat Region",
      "Maharashtra Region",
      "Bombay Region"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 3,
    "category": "FED",
    "questionEn": "What is JSGIF's well-known slogan printed right below 'Jain Social Groups Int. Federation' on its logo?",
    "questionHi": "JSGIF के लोगो के ठीक नीचे लिखा गया प्रसिद्ध ध्येय वाक्य (स्लोगन) क्या है?",
    "options": [
      "Grow More to Serve More",
      "Unity in Wealth",
      "Faster Higher Stronger",
      "Work Hard Play Hard"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/downloads/logos"
  },
  {
    "id": 4,
    "category": "WORDS",
    "questionEn": "Which segment of society is denoted by the word 'Yuva' in JSGIF's Yuva Forum?",
    "questionHi": "JSGIF के युवा फोरम में 'युवा' (Yuva) शब्द समाज के किस वर्ग को दर्शाता है?",
    "options": [
      "Senior citizens above 65",
      "Youth / Young Jains",
      "Infants under 5",
      "Only corporate CEOs"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/about"
  },
  {
    "id": 5,
    "category": "FED",
    "questionEn": "What is the official website domain for JSG Saptapadi Matrimony?",
    "questionHi": "JSG सप्तपदी मैट्रिमोनी की आधिकारिक वेबसाइट का डोमेन क्या है?",
    "options": [
      "jsgsaptapadi.com",
      "jsgshaadi.com",
      "jainvivah.org",
      "jsgmatches.in"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/ventures"
  },
  {
    "id": 6,
    "category": "MH_PUNE",
    "questionEn": "How many active Sangini Forums belong to the Maharashtra Region on jsgif.org?",
    "questionHi": "jsgif.org पर महाराष्ट्र रीजन में कुल कितने सक्रिय संगिनी फोरम हैं?",
    "options": [
      "2 Sangini Forums",
      "19 Sangini Forums",
      "25 Sangini Forums",
      "8 Sangini Forums"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 7,
    "category": "WORDS",
    "questionEn": "Which Jain motto surrounds the center wheel emblem on the official JSG Flag?",
    "questionHi": "आधिकारिक JSG ध्वज के मध्य चक्र चिह्न के चारों ओर कौन-सा जैन आदर्श वाक्य लिखा होता है?",
    "options": [
      "Vande Mataram",
      "Ahimsa Paramo Dharmah",
      "Jai Jawan Jai Kisan",
      "Satyam Shivam Sundaram"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsg_gyan_vistarak.pdf p.86"
  },
  {
    "id": 8,
    "category": "MH_PUNE",
    "questionEn": "In Maharashtra Region's 2025–2027 leadership team on jsgif.org, how many Vice Chairmen serve the Region?",
    "questionHi": "jsgif.org पर महाराष्ट्र रीजन की 2025–2027 नेतृत्व टीम में कितने वाइस चेयरमैन (Vice Chairmen) हैं?",
    "options": [
      "3 Vice Chairmen",
      "1 Vice Chairman",
      "6 Vice Chairmen",
      "10 Vice Chairmen"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 9,
    "category": "CONST",
    "questionEn": "In Couple Membership, who gets voting rights in local Group elections?",
    "questionHi": "दंपति सदस्यता में स्थानीय ग्रुप चुनावों में मतदान का अधिकार किसे प्राप्त होता है?",
    "options": [
      "Only the husband",
      "Only the wife",
      "Both husband and wife",
      "Neither spouse"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf"
  },
  {
    "id": 10,
    "category": "MH_PUNE",
    "questionEn": "Which pioneer Pune chapter holds Directory Number 7 — the oldest group in Maharashtra Region?",
    "questionHi": "डायरेक्टरी नंबर 7 के साथ महाराष्ट्र रीजन का सबसे पुराना पुणे ग्रुप कौन-सा है?",
    "options": [
      "JSG Pune Central",
      "JSG Pune Main",
      "JSG Pune Deccan",
      "JSG Pune Metrocity"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 11,
    "category": "CONST",
    "questionEn": "After how many months of membership does a Group member earn voting rights?",
    "questionHi": "ग्रुप की सदस्यता के कितने महीने पूरे करने पर सदस्य को मतदान का अधिकार मिलता है?",
    "options": [
      "1 month",
      "3 months",
      "36 months (3 years)",
      "12 months (1 year)"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "group_constitution.pdf"
  },
  {
    "id": 12,
    "category": "FED",
    "questionEn": "Approximately how many Jain Social Groups worldwide form the JSGIF network shown on jsgif.org?",
    "questionHi": "jsgif.org के अनुसार दुनिया भर में लगभग कितने जैन सोशल ग्रुप्स मिलकर JSGIF नेटवर्क बनाते हैं?",
    "options": [
      "100+",
      "200+",
      "400+",
      "900+"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about"
  },
  {
    "id": 13,
    "category": "WORDS",
    "questionEn": "What does 'Bimonthly' mean for JSGIF's magazine Mangalyatra on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर मंगलयात्रा पत्रिका के लिए लिखे शब्द 'Bimonthly' का क्या अर्थ है?",
    "options": [
      "Published once every 2 months",
      "Published twice every week",
      "Published once a decade",
      "Published only once at launch"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 14,
    "category": "CONST",
    "questionEn": "On or before which date each year must JSGIF and every Group hold their Annual General Meeting (AGM)?",
    "questionHi": "JSGIF और प्रत्येक ग्रुप को हर वर्ष किस तारीख को या उससे पहले अपनी वार्षिक आम सभा (AGM) बुलानी होती है?",
    "options": [
      "31 March",
      "30 September",
      "15 August",
      "31 December"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "group_constitution.pdf & jsgif_constitution.pdf"
  },
  {
    "id": 15,
    "category": "FED",
    "questionEn": "How often does JSGIF organize its Biennial Convention to celebrate unity and honor achievers?",
    "questionHi": "एकता के उत्सव और प्रतिभाओं के सम्मान के लिए JSGIF अपना द्विवार्षिक सम्मेलन कितने समय में आयोजित करता है?",
    "options": [
      "Every month",
      "Every year",
      "Every 5 years",
      "Every 2 years"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/about"
  },
  {
    "id": 16,
    "category": "CONST",
    "questionEn": "What annual contribution to JSGIF is prescribed for a Sangini Forum or Yuva Forum?",
    "questionHi": "संगिनी फोरम या युवा फोरम के लिए JSGIF को देय वार्षिक अंशदान राशि कितनी निर्धारित है?",
    "options": [
      "Rs. 25,000 + GST",
      "Rs. 50,000 + GST",
      "Rs. 100",
      "Rs. 1,000 + GST"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 17,
    "category": "MH_PUNE",
    "questionEn": "Which June 2026 Maharashtra Region event on jsgif.org/events featured online group registration?",
    "questionHi": "jsgif.org/events पर जून 2026 में महाराष्ट्र रीजन के किस कार्यक्रम में ऑनलाइन ग्रुप पंजीकरण हुआ?",
    "options": [
      "Culinary Chef Contest",
      "Indoor Sports Championship",
      "Film Festival Awards",
      "Classical Music Marathon"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/events"
  },
  {
    "id": 18,
    "category": "CONST",
    "questionEn": "In small towns or villages, what smaller minimum Couple count can start a new JSG Group?",
    "questionHi": "छोटे कस्बों या गाँवों में कितनी न्यूनतम दंपति संख्या के साथ नया JSG ग्रुप शुरू किया जा सकता है?",
    "options": [
      "5 Couple Members",
      "25 Couple Members",
      "150 Couple Members",
      "300 Couple Members"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 19,
    "category": "FED",
    "questionEn": "Besides Form A and Form B, which third module appears under Online Services on jsgif.org?",
    "questionHi": "jsgif.org की ऑनलाइन सेवाओं में Form A और Form B के अलावा तीसरा विकल्प कौन-सा है?",
    "options": [
      "Event Reporting",
      "Tax Calculator",
      "Flight Booking",
      "Passport Desk"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org Online Services"
  },
  {
    "id": 20,
    "category": "CONST",
    "questionEn": "What minimum annual contribution is fixed for an Overseas Region Group under the JSGIF Constitution?",
    "questionHi": "JSGIF संविधान के तहत ओवरसीज रीजन के ग्रुप के लिए न्यूनतम वार्षिक अंशदान कितना तय है?",
    "options": [
      "Rs. 10,000 + GST",
      "Rs. 500",
      "Rs. 1,000",
      "Rs. 1,00,000"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 21,
    "category": "MH_PUNE",
    "questionEn": "Which annual Maharashtra Region run on jsgif.org/events carries the tagline 'Run for the Future & Oxygen'?",
    "questionHi": "jsgif.org/events पर महाराष्ट्र रीजन की किस वार्षिक दौड़ की टैगलाइन 'Run for the Future & Oxygen' है?",
    "options": [
      "Vrukshathon",
      "Ahinsa Walk",
      "Jain Olympics",
      "Pune Marathon"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/events"
  },
  {
    "id": 22,
    "category": "FED",
    "questionEn": "Which three flagship community Ventures appear on jsgif.org/ventures?",
    "questionHi": "jsgif.org/ventures पर JSGIF के कौन-से तीन प्रमुख सामुदायिक उपक्रम (Ventures) प्रदर्शित हैं?",
    "options": [
      "Banking, Insurance & Airlines",
      "Schools, Colleges & Hostels",
      "Business Networking, Matrimony & Rakta Mitra",
      "Real Estate, Hotels & Cinemas"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/ventures"
  },
  {
    "id": 23,
    "category": "MH_PUNE",
    "questionEn": "Which city's Installation Ceremony (JSG Nashik Grapecity) in May 2026 is featured on jsgif.org/events?",
    "questionHi": "jsgif.org/events पर मई 2026 में किस शहर के ग्रुप (JSG Nashik Grapecity) का शपथ ग्रहण समारोह दिखाया गया है?",
    "options": [
      "Surat",
      "Udaipur",
      "Nashik",
      "Chennai"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/events"
  },
  {
    "id": 24,
    "category": "FED",
    "questionEn": "Which JSGIF Region has the highest count of Sangini Forums (19 forums) on jsgif.org?",
    "questionHi": "jsgif.org पर किस JSGIF रीजन में संगिनी फोरम की संख्या सर्वाधिक (19 फोरम) है?",
    "options": [
      "Gujarat Region",
      "South Region",
      "Bombay Region",
      "Indore Region"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/region/gujarat"
  },
  {
    "id": 25,
    "category": "MH_PUNE",
    "questionEn": "In which Indian city was the official Sangini Forum JSGIF founded on 23 June 2013?",
    "questionHi": "23 जून 2013 को आधिकारिक संगिनी फोरम JSGIF की स्थापना भारत के किस शहर में हुई थी?",
    "options": [
      "Mumbai",
      "Chennai",
      "Pune",
      "Indore"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org / Home"
  },
  {
    "id": 26,
    "category": "FED",
    "questionEn": "What are the famous chorus lines of the official JSGIF Theme Song?",
    "questionHi": "आधिकारिक JSGIF थीम सॉन्ग के प्रसिद्ध मुख्य बोल (कोरस) क्या हैं?",
    "options": [
      "Vande Mataram, Jai Hind",
      "Garv se bole hum, JSG se hai hum",
      "Jainam Jayati Shasanam",
      "Hum Honge Kamyab"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsg_gyan_vistarak.pdf p.32 & p.57"
  },
  {
    "id": 27,
    "category": "CONST",
    "questionEn": "Which food standard do both Constitutions instruct Groups and JSGIF to promote at all programs?",
    "questionHi": "दोनों संविधान ग्रुप्स और JSGIF को सभी कार्यक्रमों में किस भोजन मानक को बढ़ावा देने का निर्देश देते हैं?",
    "options": [
      "Imported fast food",
      "Midnight street buffets",
      "Energy drinks only",
      "Hygienic Jain food"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "group_constitution.pdf & jsgif_constitution.pdf"
  },
  {
    "id": 28,
    "category": "FED",
    "questionEn": "How many existing Groups were brought together in 1980 to establish JSGIF?",
    "questionHi": "1980 में JSGIF की स्थापना के लिए कितने मौजूदा ग्रुप्स को एक साथ लाया गया था?",
    "options": [
      "5 groups",
      "50 groups",
      "100 groups",
      "16 groups"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/federation/founders"
  },
  {
    "id": 29,
    "category": "CONST",
    "questionEn": "At least how many Managing Committee meetings must a Group hold per financial year?",
    "questionHi": "प्रत्येक वित्तीय वर्ष में एक ग्रुप को कम से कम कितनी प्रबंध समिति बैठकें आयोजित करनी होती हैं?",
    "options": [
      "At least 4 meetings",
      "At least 1 meeting",
      "At least 25 meetings",
      "Every single day"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "group_constitution.pdf"
  },
  {
    "id": 30,
    "category": "WORDS",
    "questionEn": "What does 'IFP' stand for on JSGIF and Regional Office Bearer boards?",
    "questionHi": "JSGIF और रीजनल पदाधिकारियों के बोर्ड पर 'IFP' का पूरा अर्थ क्या है?",
    "options": [
      "International Food Partner",
      "Indian Festival President",
      "Internal Finance Panel",
      "Immediate Former President"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/federation/office-bearers"
  },
  {
    "id": 31,
    "category": "FED",
    "questionEn": "What is the official website URL of JSGIF?",
    "questionHi": "JSGIF की आधिकारिक वेबसाइट का पता (URL) क्या है?",
    "options": [
      "https://jsgclub.com/",
      "https://jsgif.org/",
      "https://jainclub.in/",
      "https://jsgworld.net/"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org"
  },
  {
    "id": 32,
    "category": "WORDS",
    "questionEn": "Which motto in JSG's triad focuses on ethical fellowship in trade and business?",
    "questionHi": "JSG के तीन ध्येय वाक्यों में से कौन-सा वाक्य व्यापार में नैतिक भाईचारे पर केंद्रित है?",
    "options": [
      "Bandhutva Se Vyapar",
      "Bandhutva Se Yuddha",
      "Bandhutva Se Nindra",
      "Bandhutva Se Krida"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsg_gyan_vistarak.pdf p.15"
  },
  {
    "id": 33,
    "category": "MH_PUNE",
    "questionEn": "What kind of seva did Maharashtra Region perform on 28 June 2026 during the Acharya Guru Bhagwant Mangal Pravesh?",
    "questionHi": "28 जून 2026 को आचार्य गुरु भगवंत मंगल प्रवेश के अवसर पर महाराष्ट्र रीजन ने किस प्रकार की सेवा की?",
    "options": [
      "Airport pickup",
      "Tax filing camp",
      "Highway repair",
      "Bhojan Seva (serving meals)"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/events"
  },
  {
    "id": 34,
    "category": "WORDS",
    "questionEn": "What does 'Saptapadi' mean for JSG's matrimonial matchmaking portal?",
    "questionHi": "JSG के वैवाहिक पोर्टल के नाम 'सप्तपदी' (Saptapadi) का क्या अर्थ है?",
    "options": [
      "Fifty years of service",
      "A monthly business seminar",
      "A cricket tournament",
      "Seven sacred wedding steps (Matrimony)"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/ventures"
  },
  {
    "id": 35,
    "category": "MH_PUNE",
    "questionEn": "Pick the real Pune chapter officially registered on Maharashtra Region's JSGIF group roll:",
    "questionHi": "महाराष्ट्र रीजन की आधिकारिक JSGIF सूची में पंजीकृत वास्तविक पुणे ग्रुप को चुनें:",
    "options": [
      "JSG Pune Marina",
      "JSG Pune Market Yard",
      "JSG Pune Himalayas",
      "JSG Pune Howrah"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 36,
    "category": "WORDS",
    "questionEn": "What does 'Vasudhaiva Kutumbakam', the motto of Rakta Mitra, mean?",
    "questionHi": "रक्त मित्र के आदर्श वाक्य 'वसुधैव कुटुम्बकम्' का क्या अर्थ है?",
    "options": [
      "Victory to money alone",
      "The world is one family",
      "Stay inside your home",
      "Help only neighbours"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgblooddonors.com"
  },
  {
    "id": 37,
    "category": "MH_PUNE",
    "questionEn": "On which date in 2026 is JSGIF's Federation Mega Blood Donation Drive listed on jsgif.org/events?",
    "questionHi": "jsgif.org/events पर 2026 में JSGIF का मेगा रक्तदान शिविर (Mega Blood Donation Drive) किस तारीख को सूचीबद्ध है?",
    "options": [
      "1 January 2026",
      "1 May 2026",
      "16 August 2026",
      "25 December 2026"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/events"
  },
  {
    "id": 38,
    "category": "CONST",
    "questionEn": "Which flower appears alongside the letters 'JSG' in the official common emblem?",
    "questionHi": "आधिकारिक प्रतीक चिह्न (Emblem) में 'JSG' अक्षरों के साथ कौन-सा फूल बना होता है?",
    "options": [
      "Rose flower",
      "Marigold flower",
      "Lotus flower",
      "Sunflower"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf & jsgif_constitution.pdf"
  },
  {
    "id": 39,
    "category": "MH_PUNE",
    "questionEn": "Which neighboring state has four cities (Bijapur, Gulbarga, Davangere, Dharwad) in Maharashtra Region?",
    "questionHi": "महाराष्ट्र रीजन में किस पड़ोसी राज्य के चार शहर (बीजापुर, गुलबर्गा, दावणगेरे, धारवाड़) शामिल हैं?",
    "options": [
      "Gujarat",
      "Rajasthan",
      "Madhya Pradesh",
      "Karnataka"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 40,
    "category": "CONST",
    "questionEn": "What is the standard minimum Couple strength required to form a full JSG Group?",
    "questionHi": "एक पूर्ण JSG ग्रुप बनाने के लिए मानक न्यूनतम दंपति सदस्य संख्या कितनी होनी चाहिए?",
    "options": [
      "50 Couples (100 Members)",
      "10 Couples (20 Members)",
      "200 Couples (400 Members)",
      "500 Couples (1,000 Members)"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 41,
    "category": "WORDS",
    "questionEn": "What is the literal meaning of 'Rakta Mitra'?",
    "questionHi": "'रक्त मित्र' (Rakta Mitra) का शाब्दिक अर्थ क्या है?",
    "options": [
      "Friend of Blood (Blood Donor)",
      "Gold Donor",
      "Water Saver",
      "Tree Planter"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/ventures & jsgblooddonors.com"
  },
  {
    "id": 42,
    "category": "CONST",
    "questionEn": "Under jsgif.org Online Services, what is 'Form A' submitted for?",
    "questionHi": "jsgif.org की ऑनलाइन सेवाओं के अंतर्गत 'Form A' किस कार्य के लिए जमा किया जाता है?",
    "options": [
      "Annual Contribution",
      "Wedding invitations",
      "Travel bookings",
      "Quiz entries"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org Online Services"
  },
  {
    "id": 43,
    "category": "MH_PUNE",
    "questionEn": "Which Maharashtra chapter leads both 'Box Cricket (Men)' and 'Yuva Conference' committees for 2025–2027?",
    "questionHi": "2025–2027 के लिए महाराष्ट्र का कौन-सा ग्रुप 'Box Cricket (Men)' और 'Yuva Conference' दोनों कमेटियों का नेतृत्व करता है?",
    "options": [
      "JSG Pune Noble",
      "JSG Pune Down Town",
      "JSG Pune Paschim",
      "JSG Pune Arham"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 44,
    "category": "WORDS",
    "questionEn": "What is the meaning of 'Kartavya' — the official JSGIF handbook for members?",
    "questionHi": "सदस्यों के लिए आधिकारिक JSGIF पुस्तिका 'कर्तव्य' (Kartavya) का अर्थ क्या है?",
    "options": [
      "Entertainment & Drama",
      "Duty & Responsibility",
      "Wealth & Banking",
      "Sports & Games"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/kartavya"
  },
  {
    "id": 45,
    "category": "FED",
    "questionEn": "Which four guiding values appear as the Core Pillars on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर JSGIF के चार मुख्य आधार स्तंभों के रूप में कौन-से चार मूल्य दिखाए गए हैं?",
    "options": [
      "Wealth, Fame, Status, Power",
      "Sports, Cinema, Politics, Trade",
      "Silence, Fasting, Travel, Solitude",
      "Fellowship, Progress, Unity, Jain Values"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/about"
  },
  {
    "id": 46,
    "category": "MH_PUNE",
    "questionEn": "Which pioneering Pune ladies group formed on 17 August 2011 sparked the Sangini movement in JSGIF?",
    "questionHi": "17 अगस्त 2011 को बने पुणे के किस अग्रणी महिला ग्रुप ने JSGIF में संगिनी आंदोलन की शुरुआत की?",
    "options": [
      "JSG Nari Sangathan, Pune",
      "JSG Pune Queen Bee",
      "JSG Maharashtra Mahila Mandal",
      "JSG Pune Pearl Ladies"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about & Home"
  },
  {
    "id": 47,
    "category": "FED",
    "questionEn": "How many protocol ranks are listed in JSGIF's Official Order of Precedence on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर JSGIF के आधिकारिक वरीयता क्रम (Order of Precedence) में कुल कितने पद-क्रम हैं?",
    "options": [
      "3 ranks",
      "5 ranks",
      "15 ranks",
      "9 ranks"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/about"
  },
  {
    "id": 48,
    "category": "MH_PUNE",
    "questionEn": "Alongside Pune chapters, how many Pimpri-Chinchwad JSG groups operate in Maharashtra Region?",
    "questionHi": "पुणे ग्रुप्स के साथ-साथ महाराष्ट्र रीजन में पिंपरी-चिंचवड के कितने JSG ग्रुप्स कार्यरत हैं?",
    "options": [
      "Zero",
      "1 group",
      "10 groups",
      "2 groups"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 49,
    "category": "FED",
    "questionEn": "What registration fee does JSG Saptapadi Matrimony charge candidates?",
    "questionHi": "JSG सप्तपदी मैट्रिमोनी उम्मीदवारों से कितना पंजीकरण शुल्क लेता है?",
    "options": [
      "Rs. 500 per month",
      "100% Free registration",
      "Rs. 2,500 per year",
      "Rs. 5,000 lifetime"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgsaptapadi.com"
  },
  {
    "id": 50,
    "category": "MH_PUNE",
    "questionEn": "How many Kolhapur chapters (Main, Mid Town, Yuva, Evergreen, Silver Leaf) are in Maharashtra Region?",
    "questionHi": "महाराष्ट्र रीजन में कोल्हापुर की कुल कितनी शाखाएँ (Main, Mid Town, Yuva, Evergreen, Silver Leaf) हैं?",
    "options": [
      "1 group",
      "15 groups",
      "25 groups",
      "5 groups"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 51,
    "category": "FED",
    "questionEn": "What worldwide membership strength does JSGIF display on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर JSGIF दुनिया भर में अपनी कुल कितनी सदस्य संख्या दर्शाता है?",
    "options": [
      "10,000+ members",
      "25,000+ members",
      "5,000+ members",
      "75,000+ members"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/about"
  },
  {
    "id": 52,
    "category": "WORDS",
    "questionEn": "In top-to-bottom sequence, what are the five horizontal colors on the official JSG Flag?",
    "questionHi": "आधिकारिक JSG ध्वज में ऊपर से नीचे पाँच क्षैतिज रंगों का क्रम क्या है?",
    "options": [
      "Black, Brown, Pink, Grey, White",
      "Saffron, White, Green, Black, Gold",
      "Blue, Green, Orange, Purple, White",
      "Red, Yellow, White, Green, Blue"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsg_gyan_vistarak.pdf p.86"
  },
  {
    "id": 53,
    "category": "CONST",
    "questionEn": "What minimum number of active Groups is required to form and maintain a separate JSGIF Region?",
    "questionHi": "एक अलग JSGIF रीजन बनाने और बनाए रखने के लिए कम से कम कितने सक्रिय ग्रुप्स की आवश्यकता होती है?",
    "options": [
      "2 Groups",
      "8 Groups",
      "15 Groups",
      "30 Groups"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 54,
    "category": "WORDS",
    "questionEn": "What full title stands behind the initials 'JSGBNF' on jsgbiznetwork.com?",
    "questionHi": "jsgbiznetwork.com पर दिए गए संक्षिप्त रूप 'JSGBNF' का पूरा नाम क्या है?",
    "options": [
      "JSG Bilateral National Fund",
      "Jain Social Banking Guild",
      "JSG Broadcasters Network",
      "JSGIF Business Networking Forum"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgbiznetwork.com"
  },
  {
    "id": 55,
    "category": "FED",
    "questionEn": "How many total magazine editions are listed in the jsgif.org/mangalyatra archive?",
    "questionHi": "jsgif.org/mangalyatra संग्रह में मंगलयात्रा के कुल कितने अंक सूचीबद्ध हैं?",
    "options": [
      "10 editions",
      "20 editions",
      "100 editions",
      "47 editions"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/mangalyatra"
  },
  {
    "id": 56,
    "category": "WORDS",
    "questionEn": "What does the Hindi word 'Sangini' mean for JSGIF's all-ladies wing?",
    "questionHi": "JSGIF की महिला शाखा के लिए प्रयुक्त हिंदी शब्द 'संगिनी' (Sangini) का क्या अर्थ है?",
    "options": [
      "Companion / All-Ladies Wing",
      "Solo Traveler",
      "Youth Athlete",
      "Senior Trustee"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 57,
    "category": "FED",
    "questionEn": "For whom is JSGIF's GENNEXT forum designed on jsgif.org/about?",
    "questionHi": "jsgif.org/about के अनुसार JSGIF का GENNEXT फोरम किसके लिए बनाया गया है?",
    "options": [
      "Teenagers aged 13–17",
      "Senior citizens above 60",
      "Unmarried students below 21",
      "Young couples below age 40"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/about"
  },
  {
    "id": 58,
    "category": "CONST",
    "questionEn": "At least how many female members should be given preference in a Group Managing Committee?",
    "questionHi": "ग्रुप की प्रबंध समिति में कम से कम कितनी महिला सदस्यों को प्राथमिकता दी जानी चाहिए?",
    "options": [
      "Zero",
      "10 female members",
      "15 female members",
      "2 female members"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "group_constitution.pdf"
  },
  {
    "id": 59,
    "category": "WORDS",
    "questionEn": "Under what English title is the 'JSG Gyan Vistarak' handbook offered on jsgif.org?",
    "questionHi": "jsgif.org पर 'JSG ज्ञान विस्तारक' पुस्तिका किस अंग्रेजी शीर्षक से उपलब्ध है?",
    "options": [
      "Build Your Business",
      "Sports of India",
      "History of Mumbai",
      "Know Our JSG"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/documents/jsg-gyan-vistarak"
  },
  {
    "id": 60,
    "category": "CONST",
    "questionEn": "How must a local Group's official bank account be operated under the Group Constitution?",
    "questionHi": "ग्रुप संविधान के अनुसार स्थानीय ग्रुप का आधिकारिक बैंक खाता किस प्रकार संचालित किया जाना चाहिए?",
    "options": [
      "Treasurer's sole signature",
      "Any 5 members together",
      "Cash only with no bank account",
      "Joint sign of any 2: President, Secretary or Treasurer"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "group_constitution.pdf"
  },
  {
    "id": 61,
    "category": "FED",
    "questionEn": "Into how many official geographical Regions is JSGIF divided on jsgif.org/about?",
    "questionHi": "jsgif.org/about के अनुसार JSGIF को कितने आधिकारिक भौगोलिक रीजन (क्षेत्रों) में बाँटा गया है?",
    "options": [
      "10 Regions",
      "5 Regions",
      "15 Regions",
      "20 Regions"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 62,
    "category": "WORDS",
    "questionEn": "What does the lifetime JSGIF honor 'JMF' stand for?",
    "questionHi": "JSGIF के आजीवन सम्मान 'JMF' का पूरा रूप क्या है?",
    "options": [
      "Junior Member Forum",
      "Joint Management Fund",
      "Jain Mahavir Fellow",
      "Jain Merit Flag"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 63,
    "category": "FED",
    "questionEn": "What does the official abbreviation 'JSGIF' stand for?",
    "questionHi": "आधिकारिक संक्षिप्त नाम 'JSGIF' का पूरा रूप क्या है?",
    "options": [
      "Jain Social Groups International Federation",
      "Jain Sangh Global India Forum",
      "Joint Social Guild of Indian Families",
      "Jain Samaj International Foundation"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 64,
    "category": "WORDS",
    "questionEn": "Which color band on the JSG Flag represents 'Non-violence and Love' (Ahimsa & Prem)?",
    "questionHi": "JSG ध्वज की कौन-सी रंगीन पट्टी 'अहिंसा और प्रेम' का प्रतिनिधित्व करती है?",
    "options": [
      "Red band",
      "Blue band",
      "Green band",
      "Yellow band"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsg_gyan_vistarak.pdf p.86"
  },
  {
    "id": 65,
    "category": "FED",
    "questionEn": "Outside India, how many international chapters form JSGIF's Overseas Region?",
    "questionHi": "भारत के बाहर कितने अंतर्राष्ट्रीय ग्रुप्स मिलकर JSGIF का ओवरसीज रीजन बनाते हैं?",
    "options": [
      "5 groups",
      "20 groups",
      "50 groups",
      "100 groups"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/region/overseas"
  },
  {
    "id": 66,
    "category": "WORDS",
    "questionEn": "What does the word 'Bandhutva' in JSG's core motto mean?",
    "questionHi": "JSG के मुख्य ध्येय वाक्य में प्रयुक्त शब्द 'बन्धुत्व' (Bandhutva) का अर्थ क्या है?",
    "options": [
      "Wealth / Fortune",
      "Competition / Rivalry",
      "Brotherhood / Fellowship",
      "Silence / Solitude"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about & Gyan Vistarak"
  },
  {
    "id": 67,
    "category": "FED",
    "questionEn": "What educational aid fund was launched with Rs. 25 Lakhs raised for JSGFF, highlighted on jsgif.org?",
    "questionHi": "jsgif.org के अनुसार JSGFF के लिए 25 लाख रुपये जुटाकर कौन-सी शैक्षणिक सहायता योजना शुरू की गई?",
    "options": [
      "Surya Sports Scheme",
      "Vidya Vikas Yojana",
      "Kisan Krishi Fund",
      "Nagar Nigam Grant"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org / config-C0f0o1G5.js"
  },
  {
    "id": 68,
    "category": "WORDS",
    "questionEn": "What does 'Anukampadan' (an official JSGIF Committee) mean?",
    "questionHi": "JSGIF की एक आधिकारिक समिति 'अनुकंपादान' (Anukampadan) का क्या अर्थ है?",
    "options": [
      "Stage dancing",
      "Cricket bowling",
      "Compassionate charity / giving",
      "Property tax"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 69,
    "category": "FED",
    "questionEn": "How many Yuva Forums appear in the 'Extended Family' stats banner on jsgif.org/about?",
    "questionHi": "jsgif.org/about के 'Extended Family' आंकड़ों में कितने युवा फोरम दिखाई देते हैं?",
    "options": [
      "14 forums",
      "4 forums",
      "40 forums",
      "80 forums"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/about"
  },
  {
    "id": 70,
    "category": "MH_PUNE",
    "questionEn": "Which Pune-hosted youth festival ('300+ Yuvas') is featured under Programs Organised by JSGIF on jsgif.org?",
    "questionHi": "jsgif.org पर प्रदर्शित पुणे में आयोजित किस युवा उत्सव में 300 से अधिक युवाओं ने भाग लिया?",
    "options": [
      "Jain Premier League",
      "Maha Yuva Expo",
      "Yuva Jallosh",
      "Navkar Youth Carnival"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org / config"
  },
  {
    "id": 71,
    "category": "FED",
    "questionEn": "How many core activity categories (Workshops, Vivah, Utsav, Cultural, Sports, etc.) are on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर कुल कितनी प्रमुख गतिविधि श्रेणियाँ (वर्कशॉप, विवाह, उत्सव, खेल आदि) दर्शाई गई हैं?",
    "options": [
      "8 categories",
      "2 categories",
      "4 categories",
      "20 categories"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 72,
    "category": "CONST",
    "questionEn": "How many months of Group membership are needed before contesting a Group election?",
    "questionHi": "ग्रुप चुनाव लड़ने के लिए कितने महीने की ग्रुप सदस्यता आवश्यक होती है?",
    "options": [
      "24 months (2 years)",
      "3 months",
      "6 months",
      "60 months (5 years)"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "group_constitution.pdf"
  },
  {
    "id": 73,
    "category": "FED",
    "questionEn": "Complete JSGIF's 'Driving Force' motto on jsgif.org/about: 'Walk Together, Talk Together, ...'",
    "questionHi": "jsgif.org/about पर JSGIF के प्रेरक वाक्य को पूरा करें: 'Walk Together, Talk Together, ...'?",
    "options": [
      "Eat With One Plate",
      "Travel To One City",
      "Act With One Mind",
      "Sing With One Voice"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about"
  },
  {
    "id": 74,
    "category": "MH_PUNE",
    "questionEn": "A Pune-area group (JSG Pimpri Chinchwad) chairs which fitting national JSGIF committee for 2025–2027?",
    "questionHi": "2025–2027 के लिए पुणे क्षेत्र का ग्रुप (JSG Pimpri Chinchwad) किस उपयुक्त राष्ट्रीय JSGIF कमेटी का नेतृत्व कर रहा है?",
    "options": [
      "Mr & Mrs JSG Committee",
      "Overseas Visa Committee",
      "Udaipur Heritage Committee",
      "Saurashtra Cricket Committee"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 75,
    "category": "CONST",
    "questionEn": "When is an external audit optional for a Group (though submitting accounts to JSGIF stays mandatory)?",
    "questionHi": "किसी ग्रुप के लिए बाहरी ऑडिट कब वैकल्पिक होता है (हालाँकि JSGIF को खाते भेजना अनिवार्य रहता है)?",
    "options": [
      "When Couple strength is 100 or fewer",
      "When the Group is over 50 years old",
      "When strength exceeds 500 Couples",
      "Never optional under any strength"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "group_constitution.pdf"
  },
  {
    "id": 76,
    "category": "MH_PUNE",
    "questionEn": "Which Pune chapter chairs JSGIF's Business Development (B2B) & Go Seva committees on jsgif.org?",
    "questionHi": "jsgif.org के अनुसार पुणे का कौन-सा ग्रुप JSGIF की बिज़नेस डेवलपमेंट (B2B) और गो सेवा कमेटियों की अध्यक्षता करता है?",
    "options": [
      "JSG Pune Anand",
      "JSG Pune Metrocity",
      "JSG Pune Market Yard",
      "JSG Pune Sparsh"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 77,
    "category": "FED",
    "questionEn": "In which three languages are digital editions of Mangalyatra published on jsgif.org?",
    "questionHi": "jsgif.org पर मंगलयात्रा पत्रिका के डिजिटल अंक किन तीन भाषाओं में प्रकाशित होते हैं?",
    "options": [
      "Tamil, Telugu & Kannada",
      "Marathi, Bengali & Odia",
      "English, Hindi & Gujarati",
      "French, German & Spanish"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/mangalyatra"
  },
  {
    "id": 78,
    "category": "WORDS",
    "questionEn": "What does 'Nav-Vidhan Divas' (4 January 2017) celebrate in JSGIF history?",
    "questionHi": "JSGIF के इतिहास में 'नव-विधान दिवस' (4 जनवरी 2017) किस उपलक्ष्य में मनाया जाता है?",
    "options": [
      "First cricket final",
      "Launch of a phone app",
      "Re-registration as 'Jain Social Groups Int. Federation'",
      "Opening a foreign bank"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsg_gyan_vistarak.pdf p.49"
  },
  {
    "id": 79,
    "category": "CONST",
    "questionEn": "Under jsgif.org guidelines, which organizations may use official JSGIF, Sangini, and Yuva logos?",
    "questionHi": "jsgif.org के दिशानिर्देशों के अनुसार कौन-सी संस्थाएँ आधिकारिक JSGIF, संगिनी और युवा लोगो का उपयोग कर सकती हैं?",
    "options": [
      "Commercial event shops",
      "Unregistered private clubs",
      "Anyone for ads",
      "Only Groups officially registered with JSGIF"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/downloads/logos"
  },
  {
    "id": 80,
    "category": "WORDS",
    "questionEn": "What special member term does a Jain Social Group member proudly use across jsgif.org?",
    "questionHi": "jsgif.org पर जैन सोशल ग्रुप का हर सदस्य गर्व से अपने लिए किस विशेष शब्द का उपयोग करता है?",
    "options": [
      "Socialite",
      "JSGian",
      "Fedian",
      "Groupie"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org / committee-chairmen"
  },
  {
    "id": 81,
    "category": "CONST",
    "questionEn": "Which five Office Bearer posts are in every local JSG Group under the Group Constitution?",
    "questionHi": "ग्रुप संविधान के तहत प्रत्येक स्थानीय JSG ग्रुप में कौन-से पाँच मुख्य पदाधिकारी पद होते हैं?",
    "options": [
      "Mayor, Sheriff, Judge, Clerk, Auditor",
      "Captain, Coach, Umpire, Scorer, Manager",
      "President, VP, Secretary, Joint Secretary, Treasurer",
      "Director, Producer, Editor, Host, Camera"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf"
  },
  {
    "id": 82,
    "category": "MH_PUNE",
    "questionEn": "How many Zone Coordinators serve the Maharashtra Region on jsgif.org (2025–2027)?",
    "questionHi": "jsgif.org के अनुसार 2025–2027 सत्र में महाराष्ट्र रीजन में कितने ज़ोन कोऑर्डिनेटर कार्यरत हैं?",
    "options": [
      "5 Zone Coordinators",
      "1 Zone Coordinator",
      "12 Zone Coordinators",
      "20 Zone Coordinators"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 83,
    "category": "CONST",
    "questionEn": "What is 'Form B' used to report to JSGIF by 20 January every alternate year?",
    "questionHi": "प्रत्येक दूसरे वर्ष 20 जनवरी तक JSGIF को किसकी जानकारी देने के लिए 'Form B' का उपयोग होता है?",
    "options": [
      "Food catering menus",
      "Newly elected Group Office Bearers",
      "Holiday lists",
      "Sports scores"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "group_constitution.pdf & jsgif.org"
  },
  {
    "id": 84,
    "category": "WORDS",
    "questionEn": "What does JSGIF's 'Pakshishala Promotion Committee' care for?",
    "questionHi": "JSGIF की 'पक्षीशाला संवर्धन समिति' किसकी देखभाल और सेवा से जुड़ी है?",
    "options": [
      "Public libraries",
      "Bird shelters & feeding birds",
      "Highway toll booths",
      "Indoor swimming pools"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 85,
    "category": "CONST",
    "questionEn": "After completing how many months (with 2 contributions) does a new Group receive its Charter?",
    "questionHi": "स्थापना के कितने महीने (और 2 अंशदान) पूरे करने पर नए ग्रुप को उसका चार्टर (Charter) मिलता है?",
    "options": [
      "1 month",
      "3 months",
      "6 months",
      "36 months"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf"
  },
  {
    "id": 86,
    "category": "WORDS",
    "questionEn": "What kind of document is 'Samvid' published on jsgif.org?",
    "questionHi": "jsgif.org पर प्रकाशित 'संविद' (Samvid) किस प्रकार का दस्तावेज़ है?",
    "options": [
      "A restaurant directory",
      "A travel guide",
      "Constitution, bylaws & guidelines",
      "A cinema review book"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/samvid"
  },
  {
    "id": 87,
    "category": "FED",
    "questionEn": "At which bank and branch does JSGIF maintain its official bank account listed on jsgif.org?",
    "questionHi": "jsgif.org पर दी गई जानकारी के अनुसार JSGIF का आधिकारिक बैंक खाता किस बैंक और शाखा में है?",
    "options": [
      "SBI, Nariman Point",
      "HDFC Bank, Deccan",
      "Indian Bank, Prarthana Samaj Branch",
      "ICICI Bank, Shivajinagar"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/bank-details"
  },
  {
    "id": 88,
    "category": "WORDS",
    "questionEn": "What does the name of JSGIF's official magazine 'Mangalyatra' literally signify?",
    "questionHi": "JSGIF की आधिकारिक पत्रिका 'मंगलयात्रा' के नाम का शाब्दिक अर्थ क्या है?",
    "options": [
      "A dark secret road",
      "A tax ledger",
      "A sports scorecard",
      "An auspicious / sacred journey"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/mangalyatra"
  },
  {
    "id": 89,
    "category": "FED",
    "questionEn": "Which short code do you send on WhatsApp to JSG Rakta Mitra's AI Bot to find blood donors?",
    "questionHi": "रक्तदाताओं को खोजने के लिए JSG रक्त मित्र के WhatsApp AI बॉट पर कौन-सा शॉर्ट कोड भेजा जाता है?",
    "options": [
      "#help",
      "#jain",
      "#donate",
      "#bg"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgblooddonors.com"
  },
  {
    "id": 90,
    "category": "WORDS",
    "questionEn": "What does the name 'GenNext' refer to on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर 'GenNext' नाम किस वर्ग को संदर्भित करता है?",
    "options": [
      "Retired elders only",
      "School children only",
      "Next generation (young couples below 40)",
      "Overseas tourists only"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about"
  },
  {
    "id": 91,
    "category": "MH_PUNE",
    "questionEn": "Out of Maharashtra Region's 83 groups, how many carry 'Pune' in their official group name?",
    "questionHi": "महाराष्ट्र रीजन के 83 ग्रुप्स में से कितने ग्रुप्स के आधिकारिक नाम में 'Pune' शामिल है?",
    "options": [
      "10 groups",
      "20 groups",
      "38 groups",
      "70 groups"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 92,
    "category": "WORDS",
    "questionEn": "What does 'Ahimsa' (featured in JSGIF Objects & Poster Competitions) mean?",
    "questionHi": "JSGIF के उद्देश्यों और पोस्टर प्रतियोगिताओं में शामिल शब्द 'अहिंसा' (Ahimsa) का अर्थ क्या है?",
    "options": [
      "Competition",
      "Non-violence",
      "Fasting",
      "Silence"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif_constitution.pdf & committees"
  },
  {
    "id": 93,
    "category": "FED",
    "questionEn": "In which city and year was the official JSGIF Theme Song premiered for the first time?",
    "questionHi": "JSGIF का आधिकारिक थीम सॉन्ग पहली बार किस शहर और किस वर्ष प्रस्तुत किया गया था?",
    "options": [
      "Udaipur, 2010",
      "Mumbai, 1980",
      "Pune, 2013",
      "Jaipur, 2020"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsg_gyan_vistarak.pdf p.60"
  },
  {
    "id": 94,
    "category": "WORDS",
    "questionEn": "In JSG's motto triad, what does 'Bandhutva Se Seva' mean?",
    "questionHi": "JSG के तीन ध्येय वाक्यों में से 'बन्धुत्व से सेवा' का क्या अर्थ है?",
    "options": [
      "Business for Profit",
      "Travel for Leisure",
      "Competition for Prizes",
      "Fellowship through Service"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsg_gyan_vistarak.pdf p.15"
  },
  {
    "id": 95,
    "category": "CONST",
    "questionEn": "What is the elected size range of a local Group's Managing Committee?",
    "questionHi": "स्थानीय ग्रुप की निर्वाचित प्रबंध समिति (Managing Committee) के सदस्यों की संख्या सीमा क्या होती है?",
    "options": [
      "3 to 5 members",
      "6 to 9 members",
      "11 to 18 members",
      "30 to 50 members"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf"
  },
  {
    "id": 96,
    "category": "FED",
    "questionEn": "What is the official web domain for JSGIF's Business Networking platform?",
    "questionHi": "JSGIF के बिज़नेस नेटवर्किंग प्लेटफॉर्म का आधिकारिक वेब डोमेन क्या है?",
    "options": [
      "jsgmarket.in",
      "jaintrade.org",
      "jsgcommerce.net",
      "jsgbiznetwork.com"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/ventures"
  },
  {
    "id": 97,
    "category": "CONST",
    "questionEn": "Which 12-month period is the official Financial Year of JSGIF and every JSG Group?",
    "questionHi": "JSGIF और प्रत्येक JSG ग्रुप का आधिकारिक वित्तीय वर्ष (Financial Year) कौन-सी 12 महीने की अवधि है?",
    "options": [
      "1 January to 31 December",
      "1 July to 30 June",
      "1 April to 31 March",
      "Diwali to Diwali"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "group_constitution.pdf & jsgif_constitution.pdf"
  },
  {
    "id": 98,
    "category": "WORDS",
    "questionEn": "On the official JSG Flag, what does the central White band symbolize?",
    "questionHi": "आधिकारिक JSG ध्वज में बीच की सफेद पट्टी किसका प्रतीक है?",
    "options": [
      "Anger and Power",
      "Gold and Riches",
      "Peace and Purity",
      "Ocean and Depth"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsg_gyan_vistarak.pdf p.86"
  },
  {
    "id": 99,
    "category": "FED",
    "questionEn": "Across JSGIF's global site statistics, how many total Zones operate worldwide?",
    "questionHi": "JSGIF की वैश्विक वेबसाइट के आंकड़ों के अनुसार दुनिया भर में कुल कितने ज़ोन (Zones) संचालित हैं?",
    "options": [
      "12 Zones",
      "72 Zones",
      "30 Zones",
      "150 Zones"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org / siteStats"
  },
  {
    "id": 100,
    "category": "CONST",
    "questionEn": "Under Couple Membership rules in the Group Constitution, who must be 'Jain by birth'?",
    "questionHi": "ग्रुप संविधान के दंपति सदस्यता नियमों के तहत किसका 'जन्म से जैन' होना आवश्यक है?",
    "options": [
      "Only the Group Secretary",
      "The male partner of the couple",
      "Every wedding guest",
      "The building landlord"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "group_constitution.pdf"
  },
  {
    "id": 101,
    "category": "FED",
    "questionEn": "On which date was the very first Jain Social Group formed in Mumbai?",
    "questionHi": "मुंबई में सबसे पहला जैन सोशल ग्रुप किस तारीख को बनाया गया था?",
    "options": [
      "15 August 1947",
      "1 January 1965",
      "17 August 1980",
      "2 October 1975"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org / Home"
  },
  {
    "id": 102,
    "category": "CONST",
    "questionEn": "What percentage of annual Couple subscription is payable by a Group as contribution to JSGIF?",
    "questionHi": "एक ग्रुप को वार्षिक दंपति सदस्यता शुल्क का कितना प्रतिशत JSGIF को अंशदान के रूप में देना होता है?",
    "options": [
      "50%",
      "25%",
      "5%",
      "1%"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 103,
    "category": "FED",
    "questionEn": "How many visionary Founders are honored on jsgif.org as the 'pillars' who started the JSG movement?",
    "questionHi": "jsgif.org पर JSG आंदोलन शुरू करने वाले कितने दूरदर्शी संस्थापकों को 'स्तंभों' के रूप में सम्मान दिया जाता है?",
    "options": [
      "4 pillars",
      "2 pillars",
      "8 pillars",
      "12 pillars"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/federation/founders"
  },
  {
    "id": 104,
    "category": "CONST",
    "questionEn": "At most how many total terms may a member hold the same Group post (excluding Founder President)?",
    "questionHi": "संस्थापक अध्यक्ष को छोड़कर, कोई सदस्य एक ही ग्रुप पद पर अधिकतम कुल कितने कार्यकाल रह सकता है?",
    "options": [
      "1 term only",
      "2 terms",
      "5 terms",
      "Unlimited terms"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "group_constitution.pdf"
  },
  {
    "id": 105,
    "category": "MH_PUNE",
    "questionEn": "Which city in Maharashtra Region hosted both 'Box Cricket (Open)' and 'Box Cricket (Legends)' on jsgif.org?",
    "questionHi": "jsgif.org के अनुसार महाराष्ट्र रीजन के किस शहर ने 'Box Cricket (Open)' और 'Box Cricket (Legends)' की मेज़बानी की?",
    "options": [
      "Nagpur",
      "Aurangabad",
      "Nashik",
      "Pune"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org / config"
  },
  {
    "id": 106,
    "category": "FED",
    "questionEn": "In 2026, how many 'Years of Fellowship' does JSGIF display on its About page (since 1980)?",
    "questionHi": "2026 में, JSGIF अपने About पेज पर (1980 से) कितने 'वर्षों की बंधुत्व यात्रा' प्रदर्शित करता है?",
    "options": [
      "25 years",
      "46 years",
      "60 years",
      "75 years"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/about & siteStats"
  },
  {
    "id": 107,
    "category": "MH_PUNE",
    "questionEn": "Which social awareness initiative under Programs Organised by JSGIF was hosted by Maharashtra Region?",
    "questionHi": "jsgif.org के प्रमुख कार्यक्रमों में से किस सामाजिक जागरूकता अभियान की मेज़बानी महाराष्ट्र रीजन ने की?",
    "options": [
      "Selfie with Daughter",
      "Ice Bucket Challenge",
      "World Chess Olympiad",
      "Desert Camel Safari"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org / config"
  },
  {
    "id": 108,
    "category": "FED",
    "questionEn": "On which date was the Jain Social Groups International Federation (JSGIF) formally founded?",
    "questionHi": "जैन सोशल ग्रुप्स इंटरनेशनल फेडरेशन (JSGIF) की औपचारिक स्थापना किस तारीख को हुई थी?",
    "options": [
      "1 January 1965",
      "4 January 2017",
      "17 August 1980",
      "23 June 2013"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org / Home"
  },
  {
    "id": 109,
    "category": "MH_PUNE",
    "questionEn": "Besides Pune, which Maharashtra city has the next highest count of chapters (8 groups) on jsgif.org?",
    "questionHi": "jsgif.org पर पुणे के बाद महाराष्ट्र के किस शहर में सर्वाधिक (8 ग्रुप्स) शाखाएँ हैं?",
    "options": [
      "Baramati",
      "Satara",
      "Nashik",
      "Phaltan"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/region/maharashtra"
  },
  {
    "id": 110,
    "category": "FED",
    "questionEn": "What community service is 'Rakta Mitra' hosted at jsgblooddonors.com?",
    "questionHi": "jsgblooddonors.com पर संचालित 'रक्त मित्र' किस सामुदायिक सेवा से जुड़ा है?",
    "options": [
      "A Jain recipe website",
      "A sports cricket league",
      "JSG Blood Donors Network",
      "A travel booking desk"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/ventures & jsgblooddonors.com"
  },
  {
    "id": 111,
    "category": "WORDS",
    "questionEn": "What does 'Sadharmik Bhakti' (a JSGIF Committee) stand for in community service?",
    "questionHi": "सामुदायिक सेवा में 'साधर्मिक भक्ति' (Sadharmik Bhakti) समिति का क्या तात्पर्य है?",
    "options": [
      "Overseas tourism",
      "Gold trading",
      "Fashion events",
      "Support & care for fellow needy Jains"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 112,
    "category": "FED",
    "questionEn": "Which motto does jsgif.org/about say JSGIF spreads across all four sects of Jains?",
    "questionHi": "jsgif.org/about के अनुसार JSGIF जैन समाज के चारों संप्रदायों में कौन-सा मूल मंत्र फैलाता है?",
    "options": [
      "Satyameva Jayate",
      "Bandhutva Se Prem",
      "Atithi Devo Bhava",
      "Vande Mataram"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "jsgif.org/about"
  },
  {
    "id": 113,
    "category": "WORDS",
    "questionEn": "What charitable work does JSGIF's 'Go Seva (Gograss) Committee' promote?",
    "questionHi": "JSGIF की 'गो सेवा (गोग्रास) समिति' किस पुण्य कार्य को बढ़ावा देती है?",
    "options": [
      "Serving & feeding cows",
      "Teaching coding",
      "Hosting film awards",
      "Running marathons"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/federation/committee-chairmen"
  },
  {
    "id": 114,
    "category": "FED",
    "questionEn": "How many Sangini Forums are highlighted on the jsgif.org/about Extended Family banner?",
    "questionHi": "jsgif.org/about के 'Extended Family' बैनर पर कितने संगिनी फोरम दर्शाए गए हैं?",
    "options": [
      "88 forums",
      "12 forums",
      "25 forums",
      "150 forums"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/about"
  },
  {
    "id": 115,
    "category": "CONST",
    "questionEn": "If a local Group is wound up, what must happen to any remaining surplus funds?",
    "questionHi": "यदि कोई स्थानीय ग्रुप भंग हो जाए, तो उसकी बची हुई अतिरिक्त राशि का क्या किया जाना चाहिए?",
    "options": [
      "Divided in cash among members",
      "Devoted to charitable objects; never divided",
      "Given to one donor privately",
      "Spent on a luxury vacation"
    ],
    "correctIndex": 1,
    "correctLetter": "B",
    "source": "group_constitution.pdf"
  },
  {
    "id": 116,
    "category": "FED",
    "questionEn": "Which four Jain sects (Firkas) are united under the JSGIF banner on jsgif.org/about?",
    "questionHi": "jsgif.org/about के अनुसार JSGIF के बैनर तले जैन धर्म के कौन-से चार संप्रदाय (फिरके) एकजुट हैं?",
    "options": [
      "Theravada, Mahayana, Zen & Vajrayana",
      "Shaiva, Vaishnava, Shakta & Smarta",
      "Shwetamber, Digambar, Sthanakwasi & Terapanthi",
      "Swaminarayan, Arya Samaj, Sikh & Sufi"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about"
  },
  {
    "id": 117,
    "category": "CONST",
    "questionEn": "What is the standard term of office for elected Office Bearers of a local JSG Group?",
    "questionHi": "स्थानीय JSG ग्रुप के निर्वाचित पदाधिकारियों (Office Bearers) का मानक कार्यकाल कितने समय का होता है?",
    "options": [
      "2 years",
      "1 year",
      "4 years",
      "5 years"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "group_constitution.pdf"
  },
  {
    "id": 118,
    "category": "FED",
    "questionEn": "What age bracket is listed for the YUVA Forum on jsgif.org/about?",
    "questionHi": "jsgif.org/about पर YUVA फोरम के लिए कौन-सी आयु सीमा दी गई है?",
    "options": [
      "10–15 years",
      "28–40 years",
      "18–26 years",
      "Above 50 years"
    ],
    "correctIndex": 2,
    "correctLetter": "C",
    "source": "jsgif.org/about"
  },
  {
    "id": 119,
    "category": "CONST",
    "questionEn": "In which city is the permanent Registered Office of JSGIF located under the Constitution?",
    "questionHi": "संविधान के अनुसार JSGIF का स्थायी पंजीकृत कार्यालय किस शहर में स्थित है?",
    "options": [
      "Pune",
      "New Delhi",
      "Ahmedabad",
      "Mumbai"
    ],
    "correctIndex": 3,
    "correctLetter": "D",
    "source": "jsgif_constitution.pdf"
  },
  {
    "id": 120,
    "category": "FED",
    "questionEn": "Which pioneer chapter holds Directory Number 1 in the entire Federation on jsgif.org?",
    "questionHi": "jsgif.org पर पूरे फेडरेशन में डायरेक्टरी नंबर 1 किस अग्रणी ग्रुप के पास है?",
    "options": [
      "JSG Mumbai Main",
      "JSG Pune Main",
      "JSG Rajkot Main",
      "JSG Indore Main"
    ],
    "correctIndex": 0,
    "correctLetter": "A",
    "source": "jsgif.org/region/bombay"
  }
];
