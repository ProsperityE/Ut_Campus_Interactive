// PHASE 3 · Public history content. This module is the only source for the cards.
// A card cites its heading, date and description in sources. Each timeline row
// is [display year, original text, ...supporting URLs]. A variant replaces a
// row in just one era. The first row previews a future site unless overridden.
// UT Direct's "UT Building Since" date is an inventory date, not necessarily opening.
const directory = code => 'https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/UTM/'+code+'/'
const s = {
  capitol: 'https://www.tshaonline.org/handbook/entries/capitol',
  briscoe: 'https://briscoecenter.org/about/',
  activity: 'https://universityunions.utexas.edu/visit/wcp/virtual-tour',
  arena: 'https://news.utexas.edu/2022/04/19/multi-purpose-moody-center-opens/',
  arts: 'https://www.utexas.edu/campus-life/arts-and-culture',
  ballroom: 'https://news.utexas.edu/2013/10/25/texas-union-ballroom-renamed-to-honor-pioneering-university-alumnus-and-administrator/',
  battle: 'https://news.utexas.edu/2026/10/21/battle-hall-the-source-of-our-style/',
  battleRestoration: 'https://news.utexas.edu/2026/11/04/battle-hall-reborn/',
  batts: 'https://www.tshaonline.org/handbook/entries/batts-robert-lynn',
  bells: 'https://news.utexas.edu/2026/02/05/with-bells-on/',
  benedict: 'https://www.tshaonline.org/handbook/entries/benedict-harry-yandell',
  blanton: 'https://news.utexas.edu/2023/05/15/blanton-museums-redesigned-grounds-open-to-the-public/',
  blantonPlan: 'https://news.utexas.edu/2021/01/12/blanton-museum-of-art-announces-new-grounds-initiative-that-will-transform-museum-experience/',
  calhoun: 'https://www.tshaonline.org/handbook/entries/calhoun-john-william',
  castaneda: 'https://www.tshaonline.org/handbook/entries/castaneda-carlos-eduardo',
  catalog: 'https://catalog.utexas.edu/general-information/the-university/historical-sketch/',
  chase: 'https://news.utexas.edu/2025/01/23/ut-architecture-library-named-for-texas-first-black-architect/',
  cret: 'https://www.tshaonline.org/handbook/entries/cret-paul-philippe',
  dellMed: 'https://dellmed.utexas.edu/about-dell-med/history',
  destinations: 'https://www.utexas.edu/campus-life/campus-destinations',
  eerGift: 'https://news.utexas.edu/2013/01/04/national-instruments-co-founder-contributes-10-million-to-cockrell-school-of-engineering-for-the-engineering-education-and-research-center/',
  eerGround: 'https://news.utexas.edu/2015/02/24/media-advisory-cockrell-school-to-hold-groundbreaking-ceremony-for-engineering-education-and-research-center/',
  eerOpening: 'https://news.utexas.edu/2017/09/25/new-engineering-building-to-open-at-ut-austin/',
  facComputing: 'https://news.utexas.edu/2011/02/24/computing-classroom-in-flawn-academic-center-brings-advanced-scientific-computation-and-statistics-to-students/',
  facPhoto: 'https://commons.wikimedia.org/?curid=10962226',
  flawn: 'https://news.utexas.edu/2017/05/07/ut-austin-mourns-death-of-former-president-peter-flawn/',
  fountain: 'https://commons.wikimedia.org/?curid=51849826',
  fountainPhoto: 'https://commons.wikimedia.org/?curid=862259',
  garrison: 'https://news.utexas.edu/2026/09/17/video-garrison-halls-centennial/',
  garrisonBio: 'https://www.tshaonline.org/handbook/entries/garrison-george-pierce',
  gatesGround: 'https://news.utexas.edu/2010/10/29/university-of-texas-at-austin-breaks-ground-on-new-gates-computer-science-complex-and-dell-hall/',
  gatesOpening: 'https://news.utexas.edu/2013/03/06/gates-computer-science-complex-and-dell-hall-begin-new-era-of-computing-education-and-research/',
  gearingBio: 'https://www.tshaonline.org/handbook/entries/gearing-mary-edna',
  gearingCourt: 'https://news.utexas.edu/2017/04/28/seven-alternative-spots-for-taking-graduation-photos/',
  gregoryBio: 'https://www.tshaonline.org/handbook/entries/gregory-thomas-watt',
  handbook: 'https://www.tshaonline.org/handbook/entries/university-of-texas-at-austin',
  hexRally: 'https://news.utexas.edu/2026/11/22/texas-hexes/',
  hogg: 'https://news.utexas.edu/2023/10/18/historic-hogg-memorial-auditorium-reopens-after-major-renovation/',
  hoggHistory: 'https://news.utexas.edu/2023/10/19/hogg-heaven/',
  houseMarker: 'https://commons.wikimedia.org/?curid=145014573',
  jesterBio: 'https://www.tshaonline.org/handbook/entries/jester-beauford-halbert',
  jesterEast: 'https://housing.utexas.edu/housing/residence-halls/residence-hall-locations/jester-east-hall',
  jesterWest: 'https://housing.utexas.edu/housing/residence-halls/residence-hall-locations/jester-west-hall',
  joyce: 'https://commons.wikimedia.org/?curid=52968863',
  laser: 'https://news.utexas.edu/2011/08/29/the-worlds-most-powerful-laser/',
  lbj: 'https://www.tshaonline.org/handbook/entries/lyndon-baines-johnson-library-and-museum',
  lbjConference: 'https://commons.wikimedia.org/?curid=147608598',
  mezes: 'https://www.tshaonline.org/handbook/entries/mezes-sidney-edward',
  moodyGift: 'https://news.utexas.edu/2019/11/09/moody-foundation-donates-130m-to-ut-new-arena-to-be-named-moody-center/',
  moodySite: 'https://commons.wikimedia.org/?curid=90683860',
  museum: 'https://www.tshaonline.org/handbook/entries/texas-memorial-museum',
  nixon: 'https://commons.wikimedia.org/?curid=4808009',
  oakPhoto: 'https://news.utexas.edu/2019/06/26/nature-on-the-forty-acres-in-photos/',
  oaks: 'https://news.utexas.edu/2017/06/14/ut-campus-photo-guide/',
  oldMain: 'https://tarlton.law.utexas.edu/ut-law-buildings/old-main',
  organ: 'https://news.utexas.edu/2013/01/25/no-longer-a-pipe-dream/',
  ovalOffice: 'https://commons.wikimedia.org/?curid=60613497',
  parlin: 'https://www.tshaonline.org/handbook/entries/parlin-hanson-tufts',
  pcl: 'https://www.lib.utexas.edu/visit-us/locations/pcl',
  pclNames: 'https://www.tshaonline.org/handbook/entries/perry-castaneda-library',
  perry: 'https://www.tshaonline.org/handbook/entries/perry-ervin-sewell',
  pond: 'https://biodiversity.utexas.edu/community-engagement/turtle-pond',
  pondStudy: 'https://news.utexas.edu/2026/09/17/student-researchers-gain-hands-on-experience-in-uts-turtle-pond/',
  portraits: 'https://news.utexas.edu/2025/12/08/finding-your-perfect-photo-backdrop-on-the-forty-acres/',
  ransom: 'https://www.tshaonline.org/handbook/entries/harry-ransom-humanities-research-center',
  renaming: 'https://news.utexas.edu/2020/07/13/ut-diversity-initiatives-will-redefine-campus-symbolism-and-will-recruit-support-and-retain-top-talent/',
  residenceArt: 'https://news.utexas.edu/2013/01/18/living-and-learning/',
  spinach: 'https://news.utexas.edu/2025/09/15/4-tons-of-spinach-3-professors-and-1-life-changing-discovery/',
  squirrel: 'https://commons.wikimedia.org/?curid=128958739',
  stacks: 'https://news.utexas.edu/2026/06/15/the-librarys-heyday-1933-1977/',
  stadium: 'https://news.utexas.edu/2026/11/11/honoring-those-who-served-veteran-landmarks-and-resources-at-ut/',
  stadiumField: 'https://news.utexas.edu/2014/08/28/video-day-in-the-life-of-dkr-stadium/',
  starGuide: 'https://news.utexas.edu/2016/05/19/summer-guide-to-history-and-science-on-campus/',
  stars: 'https://outreach.as.utexas.edu/public/parties.html',
  suttonBio: 'https://www.tshaonline.org/handbook/entries/sutton-william-seneca',
  sweatt: 'https://utincontext.la.utexas.edu/sweatt-v-painter-gallery-and-entry/',
  sweattNews: 'https://law.utexas.edu/news/2020/09/17/history-made-70-years-ago-this-week-heman-sweatt-enrolls/',
  telescope: 'https://outreach.as.utexas.edu/public/painter.html',
  thenNow: 'https://news.utexas.edu/2026/09/01/ut-then-and-now/',
  tonight: 'https://news.utexas.edu/2019/11/18/jimmy-fallon-came-to-uts-campus-and-it-was-as-fun-as-you-would-think/',
  tower: 'https://tower.utexas.edu/history/',
  traditions: 'https://www.utexas.edu/about/longhorn-traditions',
  union: 'https://universityunions.utexas.edu/texas-union/virtual-tour',
  unveiling: 'https://commons.wikimedia.org/?curid=52869233',
  welchLab: 'https://news.utexas.edu/2024/10/10/gift-from-love-titos-helps-build-instrument-to-track-ultrafast-electrons-in-nanomaterials/',
}

function card(name,built,desc,sources,moments,options={}){
  return {name,built,desc,sources,moments,...options}
}
const jester = card('Jester Center',1969,'Jester East and West give the south side of campus its pair of residence hall towers.',
  [directory('JES'),directory('JCD'),s.jesterEast,s.jesterWest],[
    [1969,'Jester joined the campus. Its namesake, Beauford Jester, earned two degrees at UT before serving as a regent.',directory('JES'),s.jesterBio],
    [1986,'On the night of the first official Hex Rally, the Longhorn Band marched past Jester, drawing students out of their dorms.',s.hexRally],
    [2013,'Students could visit a museum without leaving Jester. The Gallery of Texas Cultures was part of UT’s residence hall museum program.',s.residenceArt]
  ],{variants:{1969:{0:[1969,'You’re here for Jester’s first year. Its namesake chaired the Board of Regents when UT was planning the Tower.',directory('JES'),s.jesterBio]}}})

export const HISTORY = {
  ut: card('The University of Texas at Austin',1883,'The nickname “Forty Acres” comes from the size of UT’s original campus.',
    [s.tower,s.traditions],[
      [1883,'UT welcomed 221 students and eight professors. Classes began at the temporary Capitol while the first campus building took shape.',s.tower],
      [1937,'The Main Building and Tower opened. Behind those tall windows were stacks of library books.',s.tower],
      [2016,'Dell Medical School opened its doors to its first 50 students, bringing a new class of future doctors to campus.',s.dellMed]
    ]),
  old: card('Old Main',1884,'UT’s first building grew in three parts, starting with the Gothic west wing in front of you.',
    [s.oldMain,s.tower],[
      [1883,'On September 15, UT held its opening ceremony in the unfinished west wing. Imagine attending an opening day on a building site!',s.catalog],
      [1884,'The first wing was ready in January. If you studied law, your classroom was downstairs in the basement.',s.oldMain],
      [1899,'The east wing finished the building a decade after the center went up. Old Main now held everything from a library to a gym.',s.oldMain,s.tower]
    ]),
  mai: card('Main Building & Tower',1937,'A library in the sky became the landmark that lights up Austin after a Longhorn win.',
    [s.tower,s.traditions],[
      [1937,'The library’s stacks climbed the Tower. On October 19, people as far away as Round Rock could see its first official lighting.',s.tower],
      [1962,'A crew switched on individual office lights to spell out “UT” after an unbeaten football season.',s.tower],
      [1999,'Visitors could step out onto the observation deck again for the first time since 1974.',s.tower]
    ],{variants:{1969:{2:[1969,'The main collection is still here. A student worker retrieves your book from the stacks and sends it down in a tiny elevator.',s.stacks]}}}),
  gea: card('Mary E. Gearing Hall',1933,'This courtyard north of the Tower once welcomed students to the Home Economics Building.',
    [s.gearingCourt,s.gearingBio,s.cret],[
      [1912,'Mary Gearing came to UT to start a home economics program. Her first classrooms were in a two-room wooden outbuilding.',s.gearingBio],
      [1933,'Paul Cret put Home Economics on the same line as the Tower and Littlefield Fountain. Look back from the courtyard to see the alignment.',s.cret,s.gearingCourt],
      [1976,'UT renamed the building for Gearing, more than six decades after she started the program.',s.gearingBio]
    ],{names:{1969:'Home Economics Building'},teaser:[1933,'From the courtyard, you’ll be able to look straight back toward the Tower.',s.gearingCourt]}),
  unb: card('Texas Union',1933,'The Union is a meeting place for student groups, music fans and bowlers.',
    [s.union],[
      [1933,'Paul Cret’s student union opened. He also designed the Main Building and Tower.',s.union],
      [1960,'An expansion nearly doubled the Union’s size. New spaces included a theater and the below-street recreation area known as the Union Underground.',s.union],
      [2013,'UT named the ballroom for Shirley Bird Perry, a longtime Union leader.',s.ballroom]
    ],{variants:{1969:{1:[1960,'The Union you see in 1969 has nearly twice its original space. The recent addition includes a theater and a recreation area below street level.',s.union]}}}),
  gre: card('Gregory Gym',1930,'An early home for spectator sports grew into a place to swim and work out between classes.',
    [s.thenNow,s.destinations],[
      [1930,'Gregory Gym opened with room for 4,000 spectators. Its namesake, Thomas Gregory, helped raise the money.',s.thenNow,s.gregoryBio],
      [1936,'The student yearbook captured “Fite Nite” inside Gregory. This was the big arena on campus.',s.thenNow],
      [2022,'The new Moody Center arrived with 15,000 seats. You can still make a splash at Gregory’s indoor and outdoor pools.',s.thenNow,s.destinations]
    ],{teaser:[1930,'A gym with room for 4,000 spectators will open on this spot.',s.thenNow]}),
  btl: card('Battle Hall',1911,'This building gave UT its first dedicated library and helped set the look of the campus.',
    [s.battle,s.battleRestoration],[
      [1911,'Cass Gilbert’s library opened. Its seven levels of shelving were already full by 1923.',s.battle,s.battleRestoration],
      [1973,'The Old Library Building became Battle Hall, honoring classics professor William Battle.',s.battle],
      [2025,'UT named the architecture library for John Chase, the first Black architect licensed in Texas.',s.chase]
    ],{label:'Opened',names:{1969:'Old Library Building'},variants:{1969:{1:[1950,'The Barker Texas History Center and the Texas State Historical Association moved in. They’re still here in 1969.',s.battle]}}}),
  sut: card('Sutton Hall',1918,'Cass Gilbert designed both this former Education Building and nearby Battle Hall.',
    [s.battle],[
      [1918,'The Education Building was finished. It was Gilbert’s second completed building at UT.',s.battle],
      [1923,'Education dean William Sutton stepped up as acting university president. He had also organized summer sessions at UT.',s.suttonBio],
      [1930,'On November 26, UT named this building for Sutton, two years to the day after his death.',s.suttonBio]
    ]),
  gar: card('Garrison Hall',1926,'This home for history students carries the name of one of UT’s earliest historians.',
    [s.garrisonBio,s.garrison],[
      [1884,'George Garrison joined UT to teach English literature and history. Four years later he led the new history department.',s.garrisonBio],
      [1926,'Garrison Hall opened in the same year the history department awarded its first doctorate.',s.garrison],
      [1933,'Paul Cret’s campus plan placed Garrison on the east side of the central malls, opposite the library.',s.cret]
    ],{teaser:[1926,'The history department will get a new home the same year it awards its first doctorate.',s.garrison]}),
  wel: card('Welch Hall',1930,'The old Chemistry Building is part of today’s Welch Hall. Its attic once held a remarkable lab.',
    [directory('WEL'),s.spinach],[
      [1941,'Four tons of spinach went up to an attic lab. The result was the isolation of folic acid.',s.spinach],
      [2018,'A photographer spotted UT’s famous white squirrel outside Welch. Keep an eye on the trees when you visit.',s.squirrel],
      [2024,'UT announced plans for an instrument in the basement to watch electrons move through materials on incredibly short timescales.',s.welchLab]
    ],{label:'UT record'}),
  pai: card('Painter Hall',1933,'This building has a public telescope and an entrance commemorating a turning point in access to UT.',
    [directory('PAI'),s.telescope,s.sweatt],[
      [1950,'Heman Sweatt won his Supreme Court case challenging segregation in legal education and started law classes at UT that September.',s.sweatt,s.sweattNews],
      [2016,'UT’s summer guide invited visitors to look at the night sky from both Painter Hall and Robert Lee Moore Hall.',s.starGuide],
      [2020,'UT announced plans for the Heman M. Sweatt Entrance and a gallery about the case. Both are now part of Painter Hall.',s.renaming,s.sweatt]
    ],{label:'UT record'}),
  pcl: card('Perry-Castañeda Library',1977,'UT’s main research library honors two scholars, Carlos Castañeda and Ervin Perry.',
    [s.pcl,s.pclNames,s.stacks,directory('PCL')],[
      [1927,'Carlos Castañeda became librarian of UT’s Genaro García Collection, a resource for studying Latin America.',s.castaneda],
      [1964,'Ervin Perry earned his doctorate and joined UT’s civil engineering faculty that September.',s.perry],
      [1977,'UT’s library collection headed south. Books that once filled the Tower stacks found new shelves here.',s.stacks]
    ],{label:'Opened',teaser:[1977,'Books from the Tower will make the trip south to this new library.',s.stacks]}),
  fac: card('Flawn Academic Center',1963,'Just west of the Tower, undergraduates got a library where they could browse the shelves themselves.',
    [s.stacks,s.tower,s.facPhoto],[
      [1963,'The Undergraduate Library opened with open stacks. At the Tower, students still had to request books from staff.',s.stacks,s.tower],
      [1985,'UT renamed the Academic Center for retiring president Peter Flawn.',s.flawn],
      [2011,'A new computing classroom brought advanced statistics and scientific computing into the center.',s.facComputing]
    ],{names:{1969:'Undergraduate Library'},variants:{1969:{0:[1963,'The Undergraduate Library is just six years old on this visit. Here you can go straight to the shelves to pick out a book.',s.stacks]}}}),
  hrc: card('Harry Ransom Center',1972,'This research library and museum lets you trace how writers and artists made their work.',
    [s.ransom,s.destinations],[
      [1957,'UT established the Humanities Research Center as Harry Ransom expanded its rare book and manuscript collections.',s.ransom],
      [1972,'The collections moved from the Academic Center to their new home here.',s.ransom],
      [2015,'Visitors could see a sculpted portrait of novelist James Joyce. The bronze bust dates to 1938.',s.joyce]
    ],{teaser:[1972,'Rare books and manuscripts will move here from the Academic Center.',s.ransom]}),
  gdc: card('Gates Dell Complex',2013,'Two computer science buildings meet at a glass atrium on Speedway.',
    [s.gatesOpening],[
      [2006,'A Dell Foundation gift to the UT System included $10 million for the future complex.',s.gatesOpening],
      [2010,'A street fair called DigCS celebrated the groundbreaking.',s.gatesGround],
      [2013,'The complex opened with computing labs, student group spaces and an atrium where classmates could study together.',s.gatesOpening]
    ],{teaser:[2010,'Students will celebrate the groundbreaking with a street fair called DigCS.',s.gatesGround]}),
  eer: card('Engineering Education and Research Center',2017,'The EER brings engineering students together to build projects and learn across disciplines.',
    [s.eerOpening,s.eerGift],[
      [2013,'National Instruments co-founder James Truchard gave $10 million to help create a hands-on student project center.',s.eerGift],
      [2015,'The Cockrell School invited the campus to celebrate the groundbreaking for its 430,000-square-foot building.',s.eerGround],
      [2017,'The school celebrated the EER’s grand opening in September. Walk out toward Speedway for a view of its west face.',s.eerOpening]
    ]),
  pma: card('Physics, Math & Astronomy Building',1972,'At PMA you can follow science from a basement laser lab to rooftop stargazing.',
    [directory('PMA'),s.laser,s.stars],[
      [1972,'The building joined UT’s campus inventory. Count the floors on your way up — the directory lists 19.',directory('PMA')],
      [2011,'UT took viewers three floors down to see the Texas Petawatt laser, used to recreate extreme conditions found in space.',s.laser],
      [2020,'UT announced that Robert Lee Moore Hall would take the name of the three subjects taught here.',s.renaming,s.stars]
    ],{label:'UT record'}),
  jes:jester,
  jcd:jester,
  wcp: card('William C. Powers, Jr. Student Activity Center',2011,'Students helped fund this gathering spot with a ballroom, a black box theater and dance rehearsal space.',
    [s.activity],[
      [2006,'Students voted to fund a new activity center. The proposal earned 68 percent support.',s.activity],
      [2011,'Students walked in on February 7. A year later the center earned LEED Gold for resource efficiency.',s.activity],
      [2019,'UT named the center for former president Bill Powers. That’s where the initials WCP come from.',s.activity]
    ]),
  std: card('Darrell K Royal–Texas Memorial Stadium',1924,'The home of Longhorn football started as a memorial to Texans who served in World War I.',
    [s.stadium,s.destinations],[
      [1924,'The Longhorns played their first game here on November 8. The stadium was dedicated on Thanksgiving Day.',s.stadium],
      [1996,'UT added the name of Darrell K Royal, the coach who led Texas to three national championships.',s.stadium],
      [2009,'A new memorial plaza opened at the northwest corner on Veterans Day.',s.stadium]
    ],{variants:{1969:{
      1:[1969,'Look down at the field. This is the first year the Longhorns play on artificial turf here.',s.stadiumField],
      2:[1996,'The Texas Memorial Stadium of this visit will eventually add coach Darrell K Royal’s name.',s.stadium]
    }}}),
  mca: card('Moody Center',2022,'Basketball and big concert tours share this arena on the east side of campus.',
    [s.arena,s.moodyGift],[
      [2019,'A $130 million grant from the Moody Foundation gave the planned arena its name.',s.moodyGift],
      [2020,'Before the first concert, a construction sign announced what was coming to this spot.',s.moodySite],
      [2022,'The opening concert lineup started with two nights of John Mayer.',s.arena]
    ]),
  lbj: card('LBJ Presidential Library',1971,'President Lyndon B. Johnson’s papers are preserved here alongside museum exhibits.',
    [s.lbj,s.destinations],[
      [1971,'The library was dedicated on May 22. Presidents Johnson and Nixon stood together outside.',s.lbj,s.nixon],
      [2017,'A museum photo captures a presidential view inside a replica of Johnson’s Oval Office.',s.ovalOffice],
      [2024,'A conference brought people together here to discuss trust in the news and the future of journalism.',s.lbjConference]
    ],{variants:{1969:{0:[1971,'The building is still going up on this visit. On May 22, 1971, Presidents Nixon and Johnson will stand outside the finished library.',s.lbj,s.nixon]}}}),
  bma: card('Blanton Museum of Art',2006,'Art spills out of the galleries and onto the museum grounds at UT’s southern edge.',
    [directory('BMA'),s.blanton],[
      [1998,'Before this building opened, the museum acquired the Suida-Manning collection, with works by artists including Rubens and Veronese.',s.handbook],
      [2021,'Construction began on a project to turn the grounds between the museum buildings into an outdoor art space.',s.blanton,s.blantonPlan],
      [2023,'The grounds opened to the public in May. Look for the sound gallery east of Ellsworth Kelly’s Austin.',s.blanton]
    ],{label:'UT record',teaser:[2023,'One outdoor gallery will invite you to listen to art.',s.blanton]}),
  pac: card('Bass Concert Hall',1981,'The performing arts complex brings live entertainment to campus under the watch of some very old bells.',
    [s.hoggHistory,s.bells,s.arts],[
      [1929,'Albert Burleson donated 11 bronze bells to UT. They first hung in Old Main.',s.bells],
      [1981,'The performing arts complex opened, and the bells returned to campus from storage to stand beside Bass.',s.hoggHistory,s.bells],
      [2019,'The Tonight Show taped an episode inside the hall, dressed up in burnt orange and white.',s.tonight]
    ],{teaser:[1981,'Bells that once hung in Old Main will find a new home beside the concert hall.',s.bells]}),
  cal: card('Calhoun Hall',1968,'A math teacher who helped build the campus gave this hall its name.',
    [s.calhoun],[
      [1909,'John Calhoun became a UT mathematics instructor after working as a tutor.',s.calhoun],
      [1925,'He became university comptroller. Over the next twelve years he helped oversee construction on campus.',s.calhoun],
      [1968,'The new hall was completed and named for Calhoun. By then he had even served as interim president.',s.calhoun]
    ]),
  mez: card('Mezes Hall',1953,'Look for the ivy-covered trellis connecting the courtyards of Mezes and Benedict.',
    [s.mezes,s.gearingCourt],[
      [1908,'Sidney Mezes became UT president. He helped bring architect Cass Gilbert to campus.',s.mezes,s.battle],
      [1953,'In April the university dedicated this building to Mezes.',s.mezes],
      [2006,'Renovations to three neighboring halls brought an ivy trellis to this courtyard.',s.gearingCourt]
    ],{label:'Dedicated',teaser:[1953,'The university will dedicate this hall to former president Sidney Mezes.',s.mezes]}),
  hma: card('Hogg Memorial Auditorium',1933,'A stage for everything from student productions to symphony orchestras near the Battle Oaks.',
    [s.hogg,s.hoggHistory],[
      [1933,'The auditorium opened. In its early decades it was one of Austin’s leading performance spaces.',s.hogg],
      [2012,'John Legend joined the long list of artists who have played this stage.',s.hogg],
      [2023,'Hogg reopened after a major renovation. The renovation included removing the orchestra pit.',s.hogg]
    ],{variants:{1969:{1:[1936,'The Cactus yearbook shows much of the incoming class gathered inside the nearly new auditorium.',s.thenNow]}}}),
  par: card('Parlin Hall',1955,'This hall commemorates an English professor who spent more than two decades as a dean.',
    [directory('PAR'),s.parlin],[
      [1908,'Hanson Parlin joined UT as an English instructor.',s.parlin],
      [1923,'Parlin became a full professor. He went on to spend 21 years as dean of Arts and Sciences.',s.parlin],
      [1968,'UT gave the hall his name, eighteen years after he retired.',s.parlin]
    ],{label:'UT record'}),
  bat: card('Batts Hall',1953,'Robert Batts helped plan UT’s building program long before this hall carried his name.',
    [s.batts],[
      [1927,'Batts joined the Board of Regents. As chair he helped plan how UT would pay for new buildings.',s.batts],
      [1953,'UT dedicated the hall to Batts in April, the same month it honored Benedict and Mezes nearby.',s.batts,s.benedict,s.mezes],
      [2006,'Batts, Benedict and Mezes finished a shared round of renovations. Look for the trellis between the other two halls.',s.gearingCourt]
    ],{label:'Dedicated'}),
  ben: card('Benedict Hall',1953,'Meet the mathematician and astronomer behind the name on this South Mall hall.',
    [s.benedict,s.gearingCourt],[
      [1899,'Harry Benedict joined the faculty to teach math. He later became a professor of applied mathematics and astronomy.',s.benedict],
      [1927,'Benedict was elected UT president. Fifteen buildings were added to campus during his presidency.',s.benedict],
      [1953,'UT dedicated Benedict Hall in April. Decades later, the courtyard beside Mezes gained its ivy-covered trellis.',s.benedict,s.gearingCourt]
    ],{label:'Dedicated'}),
  hrh: card('Homer Rainey Hall',1941,'Behind these walls, Jessen Auditorium is home to a pipe organ with a second life.',
    [directory('HRH'),s.organ],[
      [1963,'The Aeolian-Skinner company built the organ that would eventually come to Rainey Hall.',s.organ],
      [2012,'Rescued from a Houston church, the organ was restored and dedicated with a December recital.',s.organ],
      [2013,'UT gave students a behind-the-scenes look at the restoration. The team had removed all 1,604 pipes for cleaning.',s.organ]
    ],{label:'UT record'}),
  fountain: card('Littlefield Fountain',1933,'A World War I memorial anchors the south end of the view toward the Tower.',
    [s.fountain,s.cret],[
      [1933,'Pompeo Coppini’s fountain was unveiled in memory of students and alumni who died in World War I.',s.fountain,s.unveiling],
      [2003,'A campus photograph frames the fountain with the Main Building rising straight behind it. Try lining up the same view.',s.fountainPhoto],
      [2025,'UT recommended the fountain as a classic backdrop for student portraits.',s.portraits]
    ]),
  pond: card('Turtle Pond',1939,'Watch for red-eared sliders in this outdoor classroom for biology students.',
    [s.pond],[
      [1939,'UT built the botanical ponds as a research site for the biology department.',s.pond],
      [2022,'Student volunteers began recording information about the turtles living here.',s.pondStudy],
      [2026,'UT reported on the student team’s study comparing red-eared sliders from different urban habitats.',s.pondStudy]
    ]),
  oaks: card('Battle Oaks',null,'These three live oaks were already growing here when the university opened.',
    [s.oaks],[
      [1883,'As students gathered for UT’s opening in September, these trees already stood on the Forty Acres.',s.oaks,s.catalog],
      [2017,'A UT photography guide paired the oaks with the nearby Barbara Jordan statue as a place to take pictures.',s.oaks],
      [2019,'A UT photographer caught a blue jay near the grove. Sometimes it pays to look up!',s.oakPhoto]
    ]),
  tmm: card('Texas Science & Natural History Museum',1939,'The original Texas Memorial Museum brings UT’s natural history collections to visitors.',
    [s.museum,s.destinations],[
      [1939,'The doors opened in January, several months after construction finished.',s.museum],
      [1948,'The Mustangs sculpture by Alexander Phimister Proctor was dedicated in front of the museum.',s.museum],
      [1959,'Texas transferred ownership of the museum to UT Austin.',s.museum]
    ],{names:{1969:'Texas Memorial Museum'},label:'Opened'}),
  lfh: card('Littlefield Home',1894,'This Victorian residence has a Texas Historical Commission marker telling its story.',
    [directory('LFH'),s.houseMarker],[
      [1894,'George Littlefield built the home from a design by James Wahrenberger.',s.houseMarker],
      [1911,'Littlefield joined UT’s Board of Regents. He helped fund buildings, grants and library collections.',s.houseMarker],
      [1935,'The house passed to the university.',s.houseMarker]
    ]),
  capitol: card('Texas State Capitol',1888,'Follow the view south from the Tower to the pink granite seat of state government.',
    [s.capitol,s.cret],[
      [1887,'Work began on the Capitol dome. The granite for the building came from near Marble Falls.',s.capitol],
      [1888,'The Goddess of Liberty was raised to the top in February. The public got a first look inside that April.',s.capitol],
      [1986,'A new aluminum statue replaced the original zinc figure. Workers had taken down the original by helicopter.',s.capitol]
    ]),
  srh: card('Sid Richardson Hall',1970,'A destination for researchers interested in the history of Texas.',
    [directory('SRH'),s.battle,s.briscoe],[
      [1950,'Before the move here, the Barker Texas History Center opened in the former university library.',s.battle],
      [1970,'A January photograph in the Briscoe Center collection gives us an early look at the new hall.',s.briscoe],
      [1971,'The Barker Center and Texas State Historical Association moved here from the Old Library Building.',s.battle,s.briscoe]
    ],{label:'UT record',teaser:[1971,'Researchers will trade the Old Library Building for a new home here.',s.battle]}),
}

// Each lead uses the sources of the indexed moment. Keep memorial text out of
// discovery, tip and reward pools, including when visiting a historical era.
const leads={
  ut:['Campus',0,'UT’s first class of 221 students had just eight professors.'],
  old:['Founding',1,'UT’s first law students headed downstairs to a basement classroom.'],
  mai:['Landmark',1,'A crew once spelled “UT” in lights using individual office windows.'],
  gea:['Courtyard',1,'This courtyard lines up with the Tower and a fountain across campus.'],
  unb:['Student life',1,'An expansion nearly doubled the building and gave students an underground hangout.'],
  gre:['Sports',0,'The original gym could fit 4,000 spectators.'],
  btl:['Library',0,'Seven levels of shelving filled up in just twelve years.'],
  sut:['Architecture',2,'The hall got its name exactly two years after William Sutton died.'],
  gar:['History',1,'This hall and UT’s first history doctorate share a birth year.'],
  wel:['Science',0,'It took four tons of spinach in an attic lab to isolate folic acid.'],
  pai:['Astronomy',1,'UT’s summer guide pointed stargazers to this hall and Robert Lee Moore Hall.'],
  pcl:['Library',2,'UT’s main library collection made the move here from inside the Tower.'],
  fac:['Library',0,'Here you could pick a book off the shelf. At the Tower, staff had to fetch it.'],
  hrc:['Museum',2,'A bronze James Joyce was among the faces visitors could meet here.'],
  gdc:['Computing',1,'Computer scientists marked the groundbreaking with a street fair called DigCS.'],
  eer:['Engineering',1,'The groundbreaking invitation described a 430,000-square-foot building.'],
  pma:['Science',1,'Three floors below ground, a laser helped recreate conditions found in space.'],
  jes:['Residence',2,'Jester residents could visit a museum without leaving their building.'],
  wcp:['Student life',0,'Students voted to pay for this center. The proposal won 68% support.'],
  std:['Sports',0,'The first game here came before the stadium’s Thanksgiving dedication.'],
  mca:['Arena',2,'John Mayer kicked off the concert lineup with two nights on stage.'],
  lbj:['Museum',1,'Visitors could peek into a replica of the Oval Office.'],
  bma:['Art',2,'One of the outdoor galleries is for listening.'],
  pac:['Performance',0,'Eleven bronze bells took a journey from Old Main to the concert hall grounds.'],
  cal:['Architecture',1,'The man this hall honors spent twelve years overseeing campus construction.'],
  mez:['Courtyard',2,'Three halls got a makeover together, including a new ivy trellis.'],
  hma:['Performance',2,'Renovators removed an entire orchestra pit.'],
  par:['Campus',2,'The hall received its name eighteen years after its namesake retired.'],
  bat:['Courtyard',1,'UT honored the namesakes of three neighboring buildings in one month.'],
  ben:['Courtyard',1,'Fifteen buildings joined campus while Harry Benedict was president.'],
  hrh:['Music',2,'Restorers removed all 1,604 organ pipes for cleaning.'],
  fountain:['Landscape',1,'You can line up the fountain and the Tower in a single photo.'],
  pond:['Nature',1,'Students keep records of the turtles that live here.'],
  oaks:['Nature',0,'These oaks were already here when UT welcomed its first students.'],
  tmm:['Museum',1,'A herd of sculpted mustangs stood guard outside the museum.'],
  lfh:['Residence',2,'A private home became part of the university.'],
  capitol:['Architecture',2,'A helicopter helped take down the original statue on the dome.'],
  srh:['Archives',2,'Two history organizations moved here together from the old library.']
}
for(const [key,[category,i,hook]] of Object.entries(leads)){
  const card=HISTORY[key]
  card.category=category
  card.hook=hook
  card.evidence=card.moments[i].slice(2)
}
HISTORY.pac.evidence.push(...HISTORY.pac.moments[1].slice(2))
HISTORY.mai.note='In 1966, a shooting at the Tower took lives and injured many people. We remember those who died and everyone affected.'
HISTORY.mai.noteSource=s.tower

export function storyKey(building,name){
  const area={'Turtle Pond':'pond','Littlefield Fountain':'fountain','Battle Oaks':'oaks'}
  const code=building?.landmark ?? building?.ref?.toLowerCase() ?? area[name]
  return Object.hasOwn(HISTORY,code)?code:undefined
}

// Short cards use UT's public building directory and the supplied OSM export.
// Only buildings matched by code AND identity receive UT inventory dates.
const inventory = {
  'relation/1710791': ["NUR", 1973, "1710 Red River St", 6],
  'relation/1711785': ["GOL", 1932, "310 Inner Campus Dr", 5],
  'relation/1736658': ["KIN", 1958, "2605 Whitis Ave", 6],
  'relation/4464605': ["RLP", 2012, "305 E 23rd St", 7],
  'relation/7478745': ["ATT", 2008, "1900 University Ave", 8],
  'way/27397850': ["BRG", 1997, "210 E Martin Luther King Blvd", 8],
  'way/27397859': ["CS3", 1970, "1910 San Jacinto Blvd", 3],
  'way/30548579': ["SJG", 1986, "2401 San Jacinto Blvd", 8],
  'way/30548773': ["DFA", 1979, "2301 Trinity St", 5],
  'way/30880226': ["IPF", 2002, "2501 Red River St", 1],
  'way/30905846': ["TRG", 2002, "1815 Trinity St", 6],
  'way/30905872': ["CDL", 1968, "1810 Red River St", 6],
  'way/31962360': ["CBA", 1962, "2110 Speedway", 10],
  'way/31962674': ["MRH", 1969, "2406 Robert Dedman Dr", 9],
  'way/31962952': ["TCC", 1970, "2405 Robert Dedman Dr", 4],
  'way/31963306': ["MAG", 1998, "2017 Robert Dedman Dr", 6],
  'way/31963393': ["UPB", 1960, "2201 Robert Dedman Dr", 1],
  'way/38607779': ["BIO", 1924, "205 W 24th St", 7],
  'way/38607780': ["WMB", 1962, "306 Inner Campus Dr", 7],
  'way/38607983': ["WCH", 1932, "120 Inner Campus Dr", 6],
  'way/38607984': ["WAG", 1931, "2210 Speedway", 6],
  'way/38607992': ["GEB", 1904, "116 Inner Campus Dr", 5],
  'way/38624858': ["SWG", 2000, "2630 Speedway", 6],
  'way/38624860': ["SSB", 1997, "100 W Dean Keeton St", 7],
  'way/38624861': ["UA9", 1968, "2609 University Ave", 4],
  'way/38624863': ["TSG", 1999, "109 W 27th St", 5],
  'way/38624864': ["ASE", 2002, "2617 Wichita St", 7],
  'way/38625297': ["PAT", 1967, "2415 Speedway", 9],
  'way/38625301': ["ECJ", 1974, "301 E Dean Keeton St", 14],
  'way/42562527': ["SAG", 1994, "2420 San Antonio St", 7],
  'way/42807636': ["D21", 2021, "2021 Guadalupe St", 31],
  'way/52480996': ["PHR", 1951, "2409 University Ave", 6],
  'way/79457819': ["CS5", 1986, "2610 San Jacinto Blvd", 2],
  'way/79457826': ["SW7", 1966, "2617 Speedway", 2],
  'way/79457840': ["EPS", 1941, "2275 Speedway", 5],
  'way/79457842': ["BRB", 1941, "2225 Speedway", 5],
  'way/79457844': ["CRH", 1955, "2501 San Jacinto Blvd", 3],
  'way/79457845': ["CPE", 1986, "200 E Dean Keeton St", 7],
  'way/79457846': ["CRD", 1937, "2501 Whitis Ave", 4],
  'way/79457847': ["LTD", 1927, "2503 Whitis Ave", 5],
  'way/79457848': ["GWB", 1951, "210 W 24th St", 5],
  'way/79457851': ["BLD", 1955, "2500 University Ave", 7],
  'way/92460208': ["ANB", 1859, "709 E Martin Luther King Blvd", 3],
  'way/92460267': ["JHH", 1888, "1823 Red River St", 3],
  'way/124952572': ["UTA", 2007, "1616 Guadalupe St", 10],
  'way/124952573': ["GUG", 2006, "417 W 17th St", 6],
  'way/125100401': ["SJH", 2000, "309 E 21st St", 7],
  'way/126017770': ["ADH", 2007, "2624 Whitis Ave", 9],
  'way/126017771': ["AHG", 1930, "2501 Wichita St", 4],
  'way/126017772': ["BUR", 1970, "2505 University Ave", 8],
  'way/126017773': ["CMA", 1973, "2504 A Whitis Ave", 9],
  'way/126017774': ["CMB", 1973, "2504 B Whitis Ave", 10],
  'way/126017775': ["FNT", 2006, "102 E 24th St", 9],
  'way/126017776': ["LCH", 1894, "2410 Whitis Ave", 2],
  'way/126017778': ["MBB", 1997, "2500 Speedway", 5],
  'way/126017780': ["NHB", 2008, "100 E 24th St", 9],
  'way/126017781': ["SEA", 2002, "108 E Dean Keeton St", 8],
  'way/126017782': ["HSM", 1973, "2504 C Whitis Ave", 4],
  'way/126017786': ["WWH", 1973, "405 W 25th St", 4],
  'way/126020358': ["ARC", 1977, "2701 Speedway", 6],
  'way/126020360': ["ETC", 1983, "204 E Dean Keeton St", 10],
  'way/126027975': ["CRB", 1973, "2200 Comal St", 2],
  'way/126027990': ["FC7", 1983, "1301 E Dean Keeton St", 1],
  'way/126029360': ["RSC", 1990, "2001 San Jacinto Blvd", 2],
  'way/126029361': ["MFH", 1999, "2011 Robert Dedman Dr", 3],
  'way/126030906': ["BEL", 1972, "2109 San Jacinto Blvd", 11],
  'way/126030910': ["MNC", 1986, "2015 San Jacinto Blvd", 4],
  'way/126033672': ["ART", 1962, "2301 San Jacinto Blvd", 5],
  'way/126033673': ["CS4", 1971, "707 E Dean Keeton St", 2],
  'way/126033678': ["FDH", 1995, "702 E Dean Keeton St", 2],
  'way/126033680': ["JON", 1976, "721 E Dean Keeton St", 7],
  'way/126033681': ["CCJ", 2000, "2500 Trinity St", 4],
  'way/126033684': ["TNH", 1952, "727 E Dean Keeton St", 6],
  'way/126134747': ["BHD", 1933, "207 E 21st St", 6],
  'way/126134750': ["SZB", 1975, "1912 Speedway", 5],
  'way/126134751': ["PHD", 1937, "305 E 21st St", 6],
  'way/126134752': ["RHD", 1936, "303 E 21st St", 6],
  'way/126148598': ["GSB", 1975, "100 W 21st St", 5],
  'way/126149671': ["POB", 2000, "201 E 24th St", 7],
  'way/126149672': ["UTX", 1964, "2110 San Jacinto Blvd", 5],
  'way/126149673': ["WIN", 1961, "300 E 23rd St", 6],
  'way/126149674': ["PPL", 1927, "301 E 24th St", 6],
  'way/126149675': ["PPA", 1968, "325 E 24th St", 1],
  'way/126149676': ["PPE", 1988, "215 E 24th St", 5],
  'way/126149677': ["JGB", 1967, "2305 Speedway", 7],
  'way/126149678': ["LTH", 1959, "303 E 24th St", 3],
  'way/126149679': ["MHD", 1956, "214 E 21st St", 5],
  'way/126569514': ["CS6", 2009, "217 E 24th St", 5],
  'way/129435969': ["COM", 1961, "124 Inner Campus Dr", 1],
  'way/130096286': ["AND", 1936, "2401 Whitis Ave", 5],
  'way/130307824': ["CT2", 2017, "325 E 24th St", 1],
  'way/130307825': ["CT1", 2009, "307 E 24th St", 2],
  'way/172047169': ["NMS", 2005, "2506 Speedway", 7],
  'way/172047174': ["BME", 2008, "107 W Dean Keeton St", 10],
  'way/172047490': ["UTC", 1984, "105 W 21st St", 6],
  'way/172665673': ["TSC", 1977, "1920 Robert Dedman Dr", 6],
  'way/187012550': ["ECG", 2017, "1200 E Martin Luther King Blvd", 9],
  'way/343256275': ["N24", 2013, "2400 Nueces St", 17],
  'way/381808291': ["AF2", 2012, "2334 N Ih 35", 1],
  'way/381834275': ["WAT", 1993, "500 E 18th St", 2],
  'way/382075770': ["CPB", 1982, "2621 Speedway", 1],
  'way/382075784': ["CLK", 2011, "307 E 21st St", 1],
  'way/516282874': ["HTB", 2016, "1601 Trinity St Bldg A", 5],
  'way/516283024': ["RRH", 2017, "300 W Martin Luther King Blvd", 10],
  'way/516285436': ["HLB", 2016, "1501 Red River St", 7],
  'way/516285446': ["SMC", 2017, "1500 Red River St", 0],
  'way/1021335881': ["HCG", 2016, "1601 Trinity St Bldg A", 6],
  'way/1054317156': ["BBR", 2023, "1965 Robert Dedman Dr", 4],
  'way/1054507728': ["HDB", 2016, "1601 Trinity St Bldg B", 9],
  'way/1164983004': ["GLT", 2021, "210 E 24th St", 8],
  'way/1419045023': ["SEZ", 2021, "2021 San Jacinto Blvd", 9],
}
const exportUrl='https://github.com/ProsperityE/Ut_Campus_Interactive/blob/a39dd7a78fce31b2a52233ba849744ce1da6583b/data/ut_campus.geojson'
export function siteCard(b){
  const url='https://www.openstreetmap.org/'+b.id
  const row=inventory[b.id]
  const street=[b.tags['addr:housenumber'],b.tags['addr:street']].filter(Boolean).join(' ')
  const distance=Math.round(Math.hypot(b.x,b.z)/10)*10
  const compass=['north','northeast','east','southeast','south','southwest','west','northwest']
  const side=compass[(Math.round(Math.atan2(b.x,-b.z)*4/Math.PI)+8)%8]
  const location='On the game map, find this building about '+distance.toLocaleString('en-US')+' m '+side+' of the Tower.'
  const facts=[[null,location,url,exportUrl]]
  const sources=[url,exportUrl]
  const area=b.x<-240?'west of the Tower':b.z>630?'south of the Forty Acres':b.x>440?'east of the Tower':b.z<-310?'north of the Tower':'near the campus core'
  let desc=b.tags['addr:street']?'Look for this building at '+street+'.':'A stop '+area+' on the game map.'
  if(row){
    const [code,year,address,floors]=row
    const link=directory(code)
    sources.unshift(link)
    desc='UT lists this building as '+code+' at '+address+'.'
    if(floors)facts.push([null,'The UT directory lists '+floors+(floors===1?' floor.':' floors.'),link])
    return card(b.name,year,desc,sources,facts,{label:'UT record'})
  }
  const start=b.tags.start_date?.match(/^\d{4}(?=-|$)/)?.[0]
  const levels=Number(b.tags['building:levels'])
  if(Number.isInteger(levels) && levels>0)facts.push([null,'OpenStreetMap records '+levels+(levels===1?' level.':' levels.'),url,exportUrl])
  else if(b.ref)facts.push([null,'Look for the code '+b.ref+' in map search.',url,exportUrl])
  else if(b.tags.building && !['yes','roof'].includes(b.tags.building))
    facts.push([null,'OpenStreetMap classifies this site as “'+b.tags.building.replaceAll('_',' ')+'”.',url,exportUrl])
  return card(b.name,start,desc,sources,facts,{label:'OSM start year'})
}
