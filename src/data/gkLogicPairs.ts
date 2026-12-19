export interface GkLogicPair {
  no: number;
  origQNo: number;
  reserve: boolean;
  gkQuestion: string;
  gkOptions: [string, string, string, string];
  gkCorrectIndex: 0 | 1 | 2 | 3;
  gkAnswerLabel: string;
  logicQuestion: string;
  logicOptions?: [string, string, string, string];
  logicAnswerLabel: string;
}

// Strict 1-to-1 pairing from both PPTs after removing Q1 of both (Original Q2 -> Set #1 ... Original Q27 -> Set #26)
export const GK_LOGIC_PAIRS: GkLogicPair[] = [
  {
    no: 1,
    origQNo: 2,
    reserve: false,
    gkQuestion: 'Which is the hardest natural substance on Earth?',
    gkOptions: ['GOLD', 'IRON', 'QUARTZ', 'DIAMOND'],
    gkCorrectIndex: 3,
    gkAnswerLabel: '[D] DIAMOND',
    logicQuestion:
      "Ganapati Bappa's plate has 21 modaks. Sujas has eaten 5 modaks and Hardik just tasted 2 more modaks. Total how many modaks remain untouched before the aarti begins?",
    logicAnswerLabel: '14 MODAKS (21 - 5 - 2 = 14)',
  },
  {
    no: 2,
    origQNo: 3,
    reserve: false,
    gkQuestion: 'Which country is called the "Land of the Rising Sun"?',
    gkOptions: ['CHINA', 'JAPAN', 'USA', 'RUSSIA'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] JAPAN',
    logicQuestion:
      'If EVEN numbers are YELLOW and ODD numbers are GREEN, what color will be the result of:\nGREEN + GREEN = ???',
    logicAnswerLabel: 'YELLOW (Odd + Odd = Even)',
  },
  {
    no: 3,
    origQNo: 4,
    reserve: false,
    gkQuestion: 'Which blood group is known as the Universal Donor for red blood cells?',
    gkOptions: ['A +VE', 'AB +VE', 'B -VE', 'O -VE'],
    gkCorrectIndex: 3,
    gkAnswerLabel: '[D] O -VE',
    logicQuestion: 'Which of the following numbers hides a famous Hindi idiom inside it?',
    logicOptions: ['6612', '7714', '9211', '8210'],
    logicAnswerLabel: '[C] 9211 (Nau Do Gyarah — 9-2-11)',
  },
  {
    no: 4,
    origQNo: 5,
    reserve: false,
    gkQuestion: 'Who was the first woman of Indian origin to travel to space?',
    gkOptions: ['SUNITA WILLIAMS', 'KALPANA CHAWLA', 'BACHENDRI PAL', 'KIRAN BEDI'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] KALPANA CHAWLA',
    logicQuestion:
      'A bus from Mumbai to Pune had 50 people. At Lonavala 14 got down & 5 boarded. At Khandala 19 got down & 10 boarded. Total how many people are left in the bus?',
    logicAnswerLabel: '32 (50 - 14 + 5 - 19 + 10 = 32)',
  },
  {
    no: 5,
    origQNo: 6,
    reserve: false,
    gkQuestion: 'In which sport does the referee toss the ball into the air over the centre circle?',
    gkOptions: ['VOLLEYBALL', 'BASKETBALL', 'FOOTBALL', 'BASEBALL'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] BASKETBALL',
    logicQuestion:
      'A zoo has 3 animals (Tiger, Rabbit, Monkey) in 3 zones (Red, Yellow, Green). The Tiger is not in Green, Rabbit is neither in Green nor Red, and Monkey is not in Red. Which zone is the Rabbit in?',
    logicAnswerLabel: 'YELLOW ZONE',
  },
  {
    no: 6,
    origQNo: 7,
    reserve: false,
    gkQuestion:
      "In which city was India's first Indian Institute of Management (IIM) established in 1961?",
    gkOptions: ['AHMEDABAD', 'BENGALURU', 'KOLKATA', 'LUCKNOW'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] KOLKATA',
    logicQuestion:
      "Total how many times does the digit '1' appear in the sequence of numbers from 1 to 20?",
    logicAnswerLabel: '12 (1, 10, 11 [two 1s], 12, 13, 14, 15, 16, 17, 18, 19)',
  },
  {
    no: 7,
    origQNo: 8,
    reserve: false,
    gkQuestion: 'Who appoints the Chief Justice of India?',
    gkOptions: ['PRIME MINISTER', 'PARLIAMENT', 'LAW MINISTER', 'PRESIDENT'],
    gkCorrectIndex: 3,
    gkAnswerLabel: '[D] PRESIDENT',
    logicQuestion: 'Which date given below is the ODD ONE OUT?',
    logicOptions: ['15 AUG 1508', '16 JAN 1601', '18 MAR 1803', '20 MAY 2020'],
    logicAnswerLabel: '[D] 20 MAY 2020 (Day + Month No. pattern: 20 + 05 = 2005, not 2020)',
  },
  {
    no: 8,
    origQNo: 9,
    reserve: false,
    gkQuestion: 'In which year was the Reserve Bank of India (RBI) established?',
    gkOptions: ['1925', '1935', '1947', '1950'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] 1935',
    logicQuestion:
      'Hardik sends a WhatsApp message in the JSG-PSC Committee group of 10 people (including himself). Everyone opens & reads it. What number shows next to "Read by" on Hardik\'s screen?',
    logicAnswerLabel: '9 (All 10 members except sender Hardik)',
  },
  {
    no: 9,
    origQNo: 10,
    reserve: false,
    gkQuestion: 'In which year was GST (Goods and Services Tax) implemented across India?',
    gkOptions: ['2015', '2016', '2017', '2018'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] 2017',
    logicQuestion:
      'Sarika was listening to FM radio in her car at volume 50. She doubled the volume to hear her favourite song, found it too loud, and halved the new volume. What is the final volume level?',
    logicAnswerLabel: '50 (50 × 2 = 100 → 100 ÷ 2 = 50)',
  },
  {
    no: 10,
    origQNo: 11,
    reserve: false,
    gkQuestion: "Who won India's first individual Olympic Gold medal at Beijing 2008?",
    gkOptions: ['VIJENDER SINGH', 'ABHINAV BINDRA', 'GAGAN NARANG', 'SUSHIL KUMAR'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] ABHINAV BINDRA',
    logicQuestion:
      'Raunak is running a race of 60 kms. After running 10 kms, he suddenly doubles his speed. How many more kms are still left for Raunak to run?',
    logicAnswerLabel: '50 KMS (60 - 10 = 50 kms remaining distance)',
  },
  {
    no: 11,
    origQNo: 12,
    reserve: false,
    gkQuestion: 'How many female players are there in one team in tennis mixed doubles?',
    gkOptions: ['ONE', 'TWO', 'THREE', 'FOUR'],
    gkCorrectIndex: 0,
    gkAnswerLabel: '[A] ONE',
    logicQuestion:
      "During the rainy season, Preeti, Shilpa & Pallavi brought their umbrellas to a meeting. While leaving, Pallavi took her own umbrella, but Preeti took someone else's. Whose umbrella did Shilpa take?",
    logicAnswerLabel: "PREETI'S UMBRELLA (Preeti took Shilpa's, leaving Preeti's for Shilpa)",
  },
  {
    no: 12,
    origQNo: 13,
    reserve: false,
    gkQuestion:
      'Total how many players from one team are on the court at the same time in Kabaddi?',
    gkOptions: ['NINE', 'SEVEN', 'FIVE', 'SIX'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] SEVEN',
    logicQuestion:
      "Sachin received a 4-digit OTP following 2 rules:\n(1) No digit should be repeated.   (2) No digit should be greater than 7.\nWhich of the following is Sachin's actual OTP?",
    logicOptions: ['3163', '4192', '5027', '7628'],
    logicAnswerLabel: '[C] 5027 (Only option with unique digits all <= 7)',
  },
  {
    no: 13,
    origQNo: 14,
    reserve: false,
    gkQuestion: 'Which Grand Slam tennis tournament is played on grass courts?',
    gkOptions: ['FRENCH OPEN', 'US OPEN', 'AUSTRALIAN OPEN', 'WIMBLEDON'],
    gkCorrectIndex: 3,
    gkAnswerLabel: '[D] WIMBLEDON',
    logicQuestion:
      'Rupesh always tells lies and hides in one box numbered 1 to 10. He says:\n(1) My box is odd.   (2) My box is smaller than 7.   (3) My box is a multiple of 5.\nWhich box number is Rupesh hiding in?',
    logicAnswerLabel: '8 (Opposite of all 3 lies: Even + >=7 + not multiple of 5 = 8)',
  },
  {
    no: 14,
    origQNo: 15,
    reserve: false,
    gkQuestion: "Who won the ICC Men's Cricketer of the Year Award for 2024?",
    gkOptions: ['SHAHEEN SHAH AFRIDI', 'VIRAT KOHLI', 'JASPRIT BUMRAH', 'PAT CUMMINS'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] JASPRIT BUMRAH',
    logicQuestion:
      "Yogesh is 10 years older than his younger brother Swapneel. Yogesh was born 10 years after their parents' marriage, while older sister Reshma was born 5 years after marriage. Age difference between oldest & youngest child?",
    logicOptions: ['10', '15', '13', '12'],
    logicAnswerLabel: '[B] 15 (Reshma is 5 yrs older than Yogesh + 10 yrs = 15 yrs)',
  },
  {
    no: 15,
    origQNo: 16,
    reserve: false,
    gkQuestion:
      "Which cricketer holds the world record for the fastest century in Men's ODI cricket?",
    gkOptions: ['CHRIS GAYLE', 'GLENN MAXWELL', 'AB DE VILLIERS', 'SHAHID AFRIDI'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] AB DE VILLIERS',
    logicQuestion:
      'Kirti, Sagar, Sanket & Rahul are four friends playing Garba. If each friend pairs up with every other friend exactly once, total how many unique pairs will be formed?',
    logicAnswerLabel: '6 PAIRS (4C2 = 6)',
  },
  {
    no: 16,
    origQNo: 17,
    reserve: false,
    gkQuestion: 'Who is known as the "Father of Indian Cinema"?',
    gkOptions: ['SATYAJIT RAY', 'RAJ KAPOOR', 'DADASAHEB PHALKE', 'V SHANTARAM'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] DADASAHEB PHALKE',
    logicQuestion:
      'Hardik, Sujas, Rahul, Yogesh & Raunak stand tallest to shortest. Hardik is taller than Rahul but shorter than Yogesh. Sujas is the shortest. Raunak is taller than Yogesh. Who stands exactly in the middle?',
    logicAnswerLabel: 'HARDIK (Raunak > Yogesh > Hardik > Rahul > Sujas)',
  },
  {
    no: 17,
    origQNo: 18,
    reserve: false,
    gkQuestion:
      'Minimum how many overs per side are required to apply the DLS method in ODI cricket?',
    gkOptions: ['10', '15', '20', '25'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] 20',
    logicQuestion:
      "Total 200 guests (equal ladies & gents) attend Hardik's party. Half the gents eat 5 Jain samosas each while one-quarter of the ladies eat 10 each, leaving none behind. Total samosas served?",
    logicAnswerLabel: '500 SAMOSAS (50 gents × 5 = 250 + 25 ladies × 10 = 250)',
  },
  {
    no: 18,
    origQNo: 19,
    reserve: false,
    gkQuestion: 'What is the smallest prime number?',
    gkOptions: ['0', '1', '2', '3'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] 2',
    logicQuestion:
      'Sujas, Rahul, Yogesh & Hardik left together at equal speed for the Pune Pariwar meeting. Yogesh went first, Sujas went after Hardik, and Rahul went before Hardik. Correct arrival order?',
    logicAnswerLabel: 'YOGESH → RAHUL → HARDIK → SUJAS',
  },
  {
    no: 19,
    origQNo: 20,
    reserve: false,
    gkQuestion: 'Which Indian city is known as the "City of Joy"?',
    gkOptions: ['MUMBAI', 'KOLKATA', 'CHENNAI', 'VARANASI'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] KOLKATA',
    logicQuestion:
      'There are 100 doors in a building. Hardik opens all odd-numbered doors and Sujas closes all even-numbered doors. In total, how many doors remain open?',
    logicAnswerLabel: '50 DOORS (All odd numbers 1, 3, 5 … 99 = 50 doors)',
  },
  {
    no: 20,
    origQNo: 21,
    reserve: false,
    gkQuestion: 'Which Indian city is known as the "Silicon Valley of India"?',
    gkOptions: ['BENGALURU', 'PUNE', 'CHENNAI', 'HYDERABAD'],
    gkCorrectIndex: 0,
    gkAnswerLabel: '[A] BENGALURU',
    logicQuestion:
      'Hardik lies ONLY on Sunday and tells the truth on all other days.\nIf Hardik says: "Tomorrow I will lie" — then which day is it today?',
    logicAnswerLabel: "SATURDAY (He speaks truth on Saturday that tomorrow Sunday he'll lie)",
  },
  {
    no: 21,
    origQNo: 22,
    reserve: false,
    gkQuestion: 'Which Bollywood actor hosted the third season of Kaun Banega Crorepati (KBC)?',
    gkOptions: ['ANUPAM KHER', 'AMITABH BACHCHAN', 'SHAH RUKH KHAN', 'SALMAN KHAN'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] SHAH RUKH KHAN',
    logicQuestion:
      'Bollywood star Hardik\'s ratings follow a pattern: [A] Masoom = 1 Star, [B] Meri Girlfriend = 2 Stars, [C] Main Hoon Bachelor = 3 Stars, [D] Miya Bibi Aur Musibat = 4 Stars.\nNext film: "Shaadi Karke Phass Gaya Yaar" = ???',
    logicAnswerLabel: 'FIVE STARS (Count the words in each film title: 5 words = 5 Stars)',
  },
  {
    no: 22,
    origQNo: 23,
    reserve: false,
    gkQuestion: 'Which is the most recently formed state of India, created in 2014?',
    gkOptions: ['JHARKHAND', 'CHHATTISGARH', 'UTTARAKHAND', 'TELANGANA'],
    gkCorrectIndex: 3,
    gkAnswerLabel: '[D] TELANGANA',
    logicQuestion:
      'Five people leave 5 pairs of identical yellow slippers (same size) outside their house. A dog runs away with 3 individual slippers. Maximum number of people who can still wear a complete pair?',
    logicAnswerLabel: '3 PEOPLE (10 - 3 = 7 individual slippers left → max 3 complete pairs)',
  },
  {
    no: 23,
    origQNo: 24,
    reserve: true,
    gkQuestion:
      'Which cricketer has NEVER hit six sixes in an over in international or first-class cricket?',
    gkOptions: ['HERSCHELLE GIBBS', 'RAVI SHASTRI', 'SANATH JAYASURIYA', 'YUVRAJ SINGH'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] SANATH JAYASURIYA',
    logicQuestion:
      'On a standard 24-hour digital clock (HH:MM), how many times in a single day do all four digits look the same?',
    logicAnswerLabel: '3 TIMES (00:00, 11:11, and 22:22)',
  },
  {
    no: 24,
    origQNo: 25,
    reserve: true,
    gkQuestion:
      'Which was the first Bollywood pair to ring the opening bell of the NASDAQ stock exchange?',
    gkOptions: ['SALMAN - KATRINA', 'SAIF - KAREENA', 'SHAH RUKH - KAJOL', 'AMITABH - JAYA'],
    gkCorrectIndex: 2,
    gkAnswerLabel: '[C] SHAH RUKH - KAJOL',
    logicQuestion:
      "If Aishwarya's birthday is on 9th April and Madhuri's birthday is on 7th March, then based on the same logic, when will Dia's actual birthday fall?",
    logicAnswerLabel: '3RD DECEMBER (Name letter count = 3, first letter D → December)',
  },
  {
    no: 25,
    origQNo: 26,
    reserve: true,
    gkQuestion:
      'Which of these sportswomen won five consecutive World Boxing Championship titles?',
    gkOptions: ['DEEPIKA KUMARI', 'MARY KOM', 'KRISHNA POONIA', 'SAINA NEHWAL'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] MARY KOM',
    logicQuestion:
      "Hardik's watch started malfunctioning at 12:00 PM and lost 5 minutes every actual hour. What is the actual time when his watch reads 7:20 PM?",
    logicAnswerLabel: '8:00 PM (8 real hrs × 55 watch-mins/hr = 440 mins = 7h 20m)',
  },
  {
    no: 26,
    origQNo: 27,
    reserve: true,
    gkQuestion: 'What is the minimum age required to become a member of the Lok Sabha?',
    gkOptions: ['21 YEARS', '25 YEARS', '30 YEARS', '35 YEARS'],
    gkCorrectIndex: 1,
    gkAnswerLabel: '[B] 25 YEARS',
    logicQuestion:
      'Hardik took three vacations in 2026: [A] 4th March to 3rd April (30 days), [B] 7th May to 5th July, [C] 11th October to ??? — Following this alternating pattern, end date of the third vacation?',
    logicOptions: ['9TH NOVEMBER', '10TH NOVEMBER', '11TH NOVEMBER', '9TH DECEMBER'],
    logicAnswerLabel: '[B] 10TH NOVEMBER (30-day / next-month minus 1-day rule: 11 - 1 = 10th Nov)',
  },
];
