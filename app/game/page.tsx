"use client";

import { useEffect, useRef, useState } from "react";
import { CreateSocket } from "../utils/api";
import { getOrCreatePlayerId } from "../utils/storage";
import { AnswerResponse, JoinMessage, MatchResponse, ReadyMessage, TimeoutResponse } from "../utils/types";
import Countdown from "./countdown";

export default function Game() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<number | null>(null);
  
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [matchId, setMatchId] = useState<number | null>(null);
  const [playerNumber, setPlayerNumber] = useState<number | null>(null);
  const [turnNumber, setTurnNumber] = useState<number | null>(null);
  
  const [question, setQuestion] = useState("");
  const [answerList, setAnswerList] = useState<string[]>([]);
  const [isTimeout, setIsTimeout] = useState(false);
  
  const socketRef = useRef<WebSocket | null>(null);
  const readySentRef = useRef(false);

  const playerId = getOrCreatePlayerId();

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
        setQuestion(data.question);
        setAnswerList((prev_list) => [...prev_list, data.question]);
        setTurnNumber(data.turn);
      } else if (data.status === "error") {
        setError(data.code)
        setIsLoading(false);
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
    setQuestion("");
    setIsTimeout(false);
    setAnswerList([]);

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

  const SubmitAnswer = async () => {
    if (matchId == null) {
      return;
    }
    const message: AnswerResponse = {
      type: "answer",
      matchId: matchId,
      playerId: playerId,
      songTitle: "Doolin Dalton/Desperado",
    }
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
                  {/* <h3>{question}</h3> */}
                  <button
                  className="disabled:text-gray-500"
                    onClick={ () => SubmitAnswer() }
                  disabled={ !isPlayersTurn() || error != null }
                  >
                    Submit
                  </button>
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