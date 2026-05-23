export const getOrCreatePlayerId = (): string => {
  let playerId = sessionStorage.getItem("playerId");

  if (!playerId) {
    playerId = crypto.randomUUID();
    sessionStorage.setItem("playerId", playerId);
  }

  return playerId
}