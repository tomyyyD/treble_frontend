"use client";

import { useEffect, useRef, useState } from "react";
import { CreateSocket } from "../utils/api";
import { getOrCreatePlayerId } from "../utils/storage";
import { AnswerResponse, JoinMessage, MatchResponse, QueryMessage, ReadyMessage, Song, TimeoutResponse } from "../utils/types";
import { useDebounce } from "../utils/useDebounce";
import Countdown from "./countdown";

export default function Game() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<number | null>(null);
  
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [matchId, setMatchId] = useState<number | null>(null);
  const [playerNumber, setPlayerNumber] = useState<number | null>(null);
  const [turnNumber, setTurnNumber] = useState<number | null>(null);
  const [answerList, setAnswerList] = useState<string[]>([]);
  const [isTimeout, setIsTimeout] = useState(false);
  
  const [answer, setAnswer] = useState("");
  const debouncedAnswer = useDebounce(answer, 500);
  const [answerOptions, setAnswerOptions] = useState<Song[]>([]);
  
  const socketRef = useRef<WebSocket | null>(null);
  const readySentRef = useRef(false);
  const playerId = getOrCreatePlayerId();

  useEffect(() => {
    // don't send a query if the string is empty
    if (!debouncedAnswer.trim()) return;

    // ensure websocket open
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) return;

    const query: QueryMessage = {
      type: "query",
      playerId: playerId,
      query_string: debouncedAnswer,
    }

    socketRef.current.send(JSON.stringify(query));
  }, [debouncedAnswer, playerId]);

  useEffect(() => {
    if (matchData?.status !== "found") return;
    if (!socketRef.current) return;
    if (socketRef.current.readyState !== WebSocket.OPEN) return;
    if (readySentRef.current) return;

    const readyMessage: ReadyMessage = {
      type: "ready",
      matchId: matchData?.matchId,
      playerId: playerId,
    }
    socketRef.current.send(JSON.stringify(readyMessage));
    readySentRef.current = true;
  }, [matchData, playerId]);

  const SocketMessageHandler = (ev: MessageEvent) => {
    try {
      const data = JSON.parse(ev.data as string) as MatchResponse;
      setError(null);
      console.log(data);
      if (data.status == "found") {
        setMatchData(data);
        setMatchId(data.matchId);
        setIsLoading(false);
        setPlayerNumber(data.playerNumber);
        setAnswerList([]);
        setTurnNumber(0);
        readySentRef.current = false;
      } else if (data.status === "waiting") {
        setMatchData(data);
      } else if (data.status === "question") {
        setAnswerList((prev_list) => [...prev_list, data.question]);
        setTurnNumber(data.turn);
        setAnswerOptions([]);
        setAnswer("");
      } else if (data.status === "error") {
        setError(data.code)
        setIsLoading(false);
      } else if (data.status == "query") {
        console.log("received query response");
        console.log(data.hits);
        setAnswerOptions(data.hits);
      }
    } catch (error) {
      console.error(error);
    }
  }

  const isPlayersTurn = () => {
    return turnNumber != null && turnNumber % 2 == playerNumber;
  }

  const FindGame = async (playerId: string) => {
    setIsLoading(true);
    setMatchData(null);
    setError(null);
    setAnswer("");
    setIsTimeout(false);
    setAnswerList([]);
    setAnswerOptions([]);

    try {
      // create websocket
      if (socketRef != null) {
        socketRef.current?.close();
      }
      const socket = CreateSocket(playerId);
      console.log("running");
      if (socket === null) {
        setError(0);
        return;
      }
      socketRef.current = socket;
      socket.onmessage = SocketMessageHandler;
      
      socket.onopen = () => {
        console.log("connected to websocket");
        const cxn_message: JoinMessage = {
          type: "join",
          playerId: playerId,
        }
        socket.send(JSON.stringify(cxn_message));
      }

      socket.onerror = () => {
        setError(0);
      }

      socket.onclose = () => {
        setMatchData(null);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error finding game:", error);
    }
  }

  const SubmitAnswer = async (option: Song) => {
    if (matchId == null || option == null) {
      return;
    }
    const message: AnswerResponse = {
      type: "answer",
      matchId: matchId,
      playerId: playerId,
      songId: option.id,
    }
    setAnswer("");
    socketRef.current?.send(JSON.stringify(message));
  }

  const handleQuestionTimerComplete = () => {
    if (matchId == null) {
      return;
    }
    console.log("timer has run out!");

    setIsTimeout(true);

    const message: TimeoutResponse = {
      type: "timeout",
      matchId: matchId,
      playerId: playerId,
    };
    socketRef.current?.send(JSON.stringify(message));
  };

  return (
    <>
      <h1>Play the Game!</h1>
      <button onClick={() => FindGame(playerId)} disabled={isLoading}>
        {isLoading ? "Searching..." : "Find a match!"}
      </button>

      <hr />

      {error != null && (
        <div style={{ color: "red" }}>
          {error == 3 && (
            <p>opponent disconnected</p>
          ) }
          {error == 0 && (
            <p>Having trouble connecting to server</p>
          ) }
          <p>There has been an error with your game</p>
        </div>
      )}

      {matchData?.status === "found" && (
        <>
          <div style={{ color: "green" }}>
            <h2>Match Found!</h2>
            <p>You are playing against: ID: {matchData.opponentId}</p>
          </div>
          <Countdown start_time={10}>
              <Countdown
                key={turnNumber ?? 0}
                start_time={20}
                onComplete={handleQuestionTimerComplete}
              />
            <div>
              { isTimeout && isPlayersTurn() ? (
                <div className="flex flex-col">
                  <h3>You`ve run out of time!</h3>
                </div>
              ) : (
                <div className="flex flex-col">
                  <input
                   onChange={ (e) => setAnswer(e.target.value) }
                   disabled={ !isPlayersTurn() || error != null }
                  />
                  {/* <button
                  className="disabled:text-gray-500"
                    onClick={ () => SubmitAnswer() }
                  disabled={ !isPlayersTurn() || error != null }
                  >
                    Submit
                  </button> */}
                  {answerOptions.map( (option, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="flex w-full items-center justify-between gap-4 text-left border border-black"
                      onClick={ () => SubmitAnswer(option) }
                    >
                        <span className="shrink-0">{option.title}</span>
                        <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-right">
                          {option.artists.map((artist) => artist.name).join(", ")}
                        </span>
                    </button>
                  ))}
                  {answerList.map( (val, idx) => (
                    <button
                      key={idx}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Countdown>
        </>
      )}

      {matchData?.status === "waiting" && (
        <div style={{ color: "orange" }}>
          <h2>Still Waiting...</h2>
          <p>No players available right now. Keep holding!</p>
        </div>
      )}
    </>
  );
}