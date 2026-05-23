
type PlayerResponse = {
  status: "found";
  opponentId: string;
  matchId: number;
}

type WaitingResponse = {
  status: "waiting";
}

enum ErrorResponseCode {
  SERVER_ERROR = 0,
  TIMEOUT = 1,
  INVALID_ID = 2,
  OPPONENT_DISCONNECT = 3,
}

type ErrorResponse = {
  status: "error";
  code: ErrorResponseCode;
}

type QuestionResponse = {
  status: "question";
  question: string;
}

export type MatchResponse = 
  PlayerResponse 
  | WaitingResponse 
  | ErrorResponse 
  | QuestionResponse;

export type ReadyMessage = {
  type: "ready",
  matchId: number,
  playerId: string,
}

export type JoinMessage = {
  type: "join",
  playerId: string,
}