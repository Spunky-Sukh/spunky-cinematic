/** Points for guessing the movie. */
export const SOLVE_POINTS = 10
/** Extra points for the first player to solve it in a round. */
export const FIRST_BONUS = 5
/** Party rooms: points the giver earns for each player who solves their movie. Set to 0 to disable. */
export const GIVER_PER_SOLVER = 2

export function solvePoints(isFirst: boolean) {
  return SOLVE_POINTS + (isFirst ? FIRST_BONUS : 0)
}
