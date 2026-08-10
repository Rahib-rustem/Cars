package com.cars.notification;

/**
 * Short-lived, single-use tickets for authenticating a WebSocket handshake that arrives on a
 * different origin than the page (e.g. a CDN domain fronting the backend, where the browser
 * won't send our same-site HttpOnly cookie). A ticket is minted from an already-authenticated
 * same-origin request (see AuthController#wsTicket) and redeemed exactly once, moments later,
 * during the handshake — unlike a raw access token, a leaked ticket is worthless after a few
 * seconds and can't be replayed for anything beyond opening that one socket.
 */
public interface WsTicketStore {

    /** Mints a new ticket bound to this user. */
    String issue(Long userId, String username);

    /** Redeems (and invalidates) a ticket; null if unknown, expired, or already used. */
    Ticket consume(String ticket);

    record Ticket(Long userId, String username) {}
}
