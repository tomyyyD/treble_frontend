"use client";

import { useEffect, useRef, useState } from "react";
// Assuming getMatchData and MatchResponse are imported here
import { CreateSocket } from "../utils/api";
import { getOrCreatePlayerId } from "../utils/storage";
import { JoinMessage, MatchResponse, ReadyMessage } from "../utils/types";

export default function Game() {
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [countdown, setCountdown] = useState(10);
  const [error, setError] = useState<number | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const readySentRef = useRef(false);

  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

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
      console.log(data);
      setError(null);
      if (data.status == "found") {
        console.log(`found game`);
        setMatchData(data);
        setIsLoading(false);
        readySentRef.current = false;
      } else if (data.status === "waiting") {
        setMatchData(data);
      } else if (data.status === "question") {
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
        }

        setCountdown(10);
        setQuestion(data.question);

        countdownIntervalRef.current = window.setInterval(() => {
          setCountdown((currentCountdown) => {
            if (currentCountdown <= 1) {
              if (countdownIntervalRef.current !== null) {
                window.clearInterval(countdownIntervalRef.current);
                countdownIntervalRef.current = null;
              }
              return 0;
            }

            return currentCountdown - 1;
          });
        }, 1000);
      } else if (data.status === "error") {
        setError(data.code)
        setIsLoading(false);
      }
    } catch (error) {
      console.error(error);
    }
  }

  const FindGame = async (playerId: string) => {
    setIsLoading(true);
    setMatchData(null);
    setError(null);

    try {
      // create websocket
      if (socketRef != null) {
        socketRef.current?.close();
      }
      const socket = CreateSocket(playerId);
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

      socket.onclose = () => {
        setMatchData(null);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error finding game:", error);
    }
  }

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
          <p>There has been an error with your game</p>
        </div>
      )}

      {matchData?.status === "found" && (
        <>
          <div style={{ color: "green" }}>
            <h2>Match Found!</h2>
            <p>You are playing against: ID: {matchData.opponentId}</p>
          </div>
          {countdown != 0 && (
            <div>
              <h3>Question will arrive in: </h3>
              <p>{countdown} seconds</p>
            </div>
          )}
          {(question != "" && countdown == 0) && (
            <div>
              <h3>{question}</h3>
              <input></input>
              <button onClick={ () => console.log(`submitting`)}>submit answer</button>
            </div>
          )}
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