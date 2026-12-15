// The first point starts the clock. Each subsequent point is an objective.
// Epoch changes require the player to switch at the preceding checkpoint.
function route(id,name,era,mode,medals,brief,points){
  const stops=points.map(([x,z,label,year=era])=>({x,z,label,era:year}))
  return {id,name,era,mode,medals,brief,stops,...stops[0]}
}
export const missions=[
  route('errand','Old Main Errand','1883',0,[13,20,38],
    'Race up College Hill with a bundle of books. Hold Shift to gallop.',[
      [-14,173,'College Hill'],[-33,36,'Bring the books to Old Main']]),
  route('shade','Made in the Shade','1883',0,[27,38,58],
    'Pack a picnic, round the west side of Old Main and meet the Battle Oaks.',[
      [34,57,'East meadow'],[-80,52,'Pick up the picnic'],[-174,-138,'Reach the Battle Oaks']]),
  route('time','Time Courier','1883',0,[27,40,65],
    'Collect a letter at Old Main. Switch to Today on the open lawn and deliver it to the Tower.',[
      [-33,36,'Old Main'],[-171,31,'Collect the letter on the west lawn'],[-64,47,'Cross the West Mall','today'],[-5,58,'Deliver to the Tower','today']]),
  route('courier','1969 Courier','1969',2,[14,23,45],
    'Pedal a campus newspaper from the Texas Union across West Mall to the Tower.',[
      [-179,28,'Texas Union'],[-91,36,'Pass the library'],[-5,61,'Deliver to the Tower']]),
  route('reel','Reel Rush','1969',0,[17,26,48],
    'The projector is waiting! Carry a film reel from Battle Hall to the Union.',[
      [-58,79,'Battle Hall'],[-52,40,'Turn onto West Mall'],[-176,28,'Bring the reel to the Union']]),
  route('future','Postcard from ’69','1969',2,[30,45,75],
    'Get a postcard at Gregory Gym and carry it into the future. Find the Gates Dell Complex in Today.',[
      [220,254,'Gregory Gym'],[194,250,'Collect the postcard'],[207,110,'Ride up Speedway','today'],[218,-19,'Head toward the glass atrium','today'],[246,-19,'Deliver to Gates Dell','today']]),
  route('class','Late for Class','today',0,[16,26,48],
    'You left your notes at the Union. Grab them and make the bell at Battle Hall.',[
      [-178,24,'Texas Union'],[-68,37,'Pick up the notes'],[-58,76,'Make it to Battle Hall']]),
  route('dash','Speedway Dash','today',1,[31,43,68],
    'Thread the promenade on a scooter. Save some boost for the last gate!',[
      [190,290,'South Speedway'],[199,182,'Pass Gregory Gym'],[209,68,'Cross the mall'],[217,-37,'Pass Gates Dell'],[225,-132,'Finish by Welch Hall']])
]
