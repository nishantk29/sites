// What job does each regular do? The source says only goalkeeper, defender, midfielder or forward. The rest shows in how they play:
// which side their passes go, how much they cross and take throw-ins, and how much they head and clear the ball.
// v holds where a player ranks for each statistic among players in the same listed position, out of 100.
export function jobOf(position, v) {
  const lean = v.leftsidePasses - v.rightsidePasses, far = Math.abs(lean), side = lean > 0 ? 'R' : 'L'; // a player on the right passes to the left
  const air = v.aerialDuels + v.attHdTotal, wide = v.totalCross + v.throwInsToOwnPlayer, clear = v.totalClearances, box = v.totalTouchesInOppositionBox;
  if (position === 'Goalkeeper') return 'GK';
  if (position === 'Defender') return clear + v.aerialDuels - wide < -35 ? `${side}B` : 'CB';
  if (position === 'Midfielder') {
    if (far > 50 && clear > 60 && v.throwInsToOwnPlayer > 95) return `${side}B`; // a midfielder filling in at full back
    if (far > 50 && clear < 32 && box >= 80) return `${side}W`;
    return box - clear >= 35 ? 'AM' : box - clear <= -20 ? 'DM' : 'CM';
  }
  if (far >= 40) return `${side}W`;
  if (air - wide < -50) return far >= 10 ? `${side}W` : 'W';
  return air >= 100 && air >= wide ? 'ST' : 'F';
}
