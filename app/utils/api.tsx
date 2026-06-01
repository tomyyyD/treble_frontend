import { MatchResponse } from "./types";

export const FetchGame = async (id: number): Promise<MatchResponse> => {
    const response = await fetch(`http://localhost:3001/poll/${id}`);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data as MatchResponse;
}

export const CreateSocket = (id: string): WebSocket | null => {
    try {
        const socket = new WebSocket(`ws://localhost:3001/gamesocket/${id}`);
        return socket;
    } catch (err) {
        console.error(err);
        return null
    }
}