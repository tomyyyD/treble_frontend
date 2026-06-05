
type PlayerResponse = {
  status: "found";
  opponentId: string;
  matchId: number;
  playerNumber: number;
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
  turn: number;
}

export type OpponentResponse = {
  status: "opponent_answer",
}

type Artist = {
  name: string;
  id: number;
}

export type Song = {
  title: string;
  artists: Artist[],
  release_year: number,
  id: number,
}

export type QueryResponse = {
  status: "query",
  hits: Song[],
}

export type MatchResponse = 
  PlayerResponse 
  | WaitingResponse 
  | ErrorResponse 
  | QuestionResponse
  | OpponentResponse
  | QueryResponse;

export type ReadyMessage = {
  type: "ready",
  matchId: number,
  playerId: string,
}

export type AnswerResponse = {
  type: "answer",
  matchId: number,
  playerId: string,
  songId: number,
}

export type TimeoutResponse = {
  type: "timeout",
  matchId: number,
  playerId: string,
}

export type JoinMessage = {
  type: "join",
  playerId: string,
}

export type QueryMessage = {
  type: "query",
  playerId: string,
  query_string: string,
}