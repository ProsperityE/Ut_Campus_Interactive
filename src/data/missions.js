// Sources describe the historical inspiration. The routes, players' tasks,
// rewards, dangers and time limits are invented for this game.
export const sources={
  tower:'https://tower.utexas.edu/lightings/',
  history:'https://tower.utexas.edu/history/',
  hex:'https://news.utexas.edu/2026/11/22/texas-hexes/',
  welcome:'https://news.utexas.edu/2025/09/05/what-goes-into-gone-to-texas/',
  opening:'https://catalog.utexas.edu/general-information/the-university/historical-sketch/',
  horns:'https://news.utexas.edu/2014/10/09/district-judge-harley-clark-man-behind-hook-em-horns-sign-dies-at-78/',
  gates:'https://news.utexas.edu/2013/03/06/gates-computer-science-complex-and-dell-hall-begin-new-era-of-computing-education-and-research/'
}
function route(id,name,era,mode,medals,brief,points,reward,story='',refs=[]){
  const stops=points.map(([x,z,label,year=era])=>({x,z,label,era:year}))
  return {id,name,era,mode,medals,brief,stops,...stops[0],reward,story,sources:refs.map(key=>sources[key])}
}
export const missions=[
  route('lights','Light the Tower','today',0,[32,58,90],
    'Match the lit offices to each blueprint. Finish all three displays before the last shift leaves.',
    [[-3,55,'Tower plaza'],[-3,55,'Switch the office lights']],
    'Tower controls at the plaza','UT lights a 1 for national championships and displays class years for special occasions.',['tower','history']),
  route('hex','Hex Rally','today',0,[46,72,105],
    'Carry the red candle north. Walk in gusts or lose the flame. Stop by a lantern to relight. Press Q beside each group to build your crowd.',
    [[-19,214,'South Mall'],[-11,187,'Recruit the first pair'],[-20,143,'Get the next pair'],[-16,107,'Bring the last two'],[-5,65,'Reach the plaza with a flame']],
    'Ember trail','At the first official rally in 1986, the band led a march to Main Mall and students raised red candles.',['hex','horns']),
  route('gone','Gone to Texas','today',0,[53,78,120],
    'Three groups, zero sense of direction. Lead them to the Tower at a walk. Galloping scatters your herd. Q calls stragglers from farther away.',
    [[-27,211,'South lawn'],[-12,185,'Round up the map readers'],[-20,143,'Find the snack committee'],[-15,103,'Collect the selfie squad'],[-5,65,'Walk everyone to the plaza']],
    'Class cap','Before classes, new students gather in front of the Tower. In 2025, orientation advisors opened shades to reveal 29.',['welcome']),
  route('bell','Late for Class','today',0,[48,73,105],
    'Gallop up Speedway, then turn left at East Mall. Red lights cost time. Dodge the crowd, jump the stairs or slip around the side.',
    [[183,375,'Speedway'],[191,286,'Cross 21st on green'],[210,62,'Turn left at East Mall'],[121,55,'Jump up the mall steps'],[108,21,'Cut north around the building'],[59,18,'Dodge the crowd'],[42,58,'Cross to the plaza'],[-5,61,'Cut across the plaza'],[-58,76,'Reach Battle Hall']],
    'Racing stripes'),
  route('parcel','Time Courier','1883',0,[56,82,120],
    'Pick up a letter. Cross time at the west lawn, then follow the flags to a computer science complex that won’t exist for 130 years. Catch three postmarks with E.',
    [[-36,51,'Old Main'],[-174,-138,'Pick up the letter at the oaks'],[-171,31,'Seal it on the west lawn'],[-64,47,'Stamp it at West Mall','today'],[-5,58,'Find the Tower','today'],[42,58,'Cross the plaza','today'],[59,18,'Cut north','today'],[108,21,'Round the building','today'],[121,55,'Stamp it on East Mall','today'],[210,62,'Turn left at Speedway','today'],[218,-19,'Turn right for the atrium','today'],[246,-19,'Deliver to Gates Dell','today']],
    'Courier scarf','The Gates Dell Complex opened in 2013.',['gates']),
  route('opening','Opening Day','1883',0,[49,77,110],
    'Rebuild a lost invitation. Gallop to three printing stations and press the correct type at each. A misprint costs eight seconds.',
    [[34,57,'College Hill'],[-14,173,'Set the date'],[-172,61,'Set the venue'],[-174,-138,'Set the class size'],[-87,25,'Take the west path'],[-33,36,'Bring the invitation to Old Main']],
    'Brass horn tips','UT opened September 15, 1883 in the unfinished west wing. Its first classes had 221 students and eight professors.',['opening','history']),
  route('courier','1969 Courier','1969',2,[14,23,45],
    'Pedal a campus newspaper from the Texas Union across West Mall to the Tower.',
    [[-179,28,'Texas Union'],[-91,36,'Pass the library'],[-5,61,'Deliver to the Tower']],'Bicycle dash medal'),
  route('dash','Speedway Dash','today',1,[31,43,68],
    'Thread the promenade on a scooter. Save boost for the last gate!',
    [[190,290,'South Speedway'],[199,182,'Pass Gregory Gym'],[209,68,'Cross the mall'],[217,-37,'Pass Gates Dell'],[225,-132,'Finish by Welch Hall']],'Scooter dash medal')
]
export const press=[
  ['Opening date','September 15','August 15','May 1'],
  ['Ceremony venue','West wing','East wing','Under the oaks'],
  ['First class size','221 students','122 students','8 students']
]
