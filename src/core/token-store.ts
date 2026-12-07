/**
 * This module adds the ability for the library to own management of access
 * tokens on the consumer's behalf. Essentially: if no token management
 * already exists in the consumer's app, this is a built-in way to provide
 * one ("managed" auth mode, as opposed to "existing", where the consumer
 * plugs in their own `AuthProvider`).
 */

/**
 * The tokens persisted for one connection in "built-in" (managed) auth mode.
 */
export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms of when the token expires */
  accessTokenExpiresAt: number; 
}

/**
 * Where a connection's tokens live when the library manages OAuth itself,
 * rather than reusing an existing app's auth service. You decide where —
 * Postgres, Redis, in-memory — by implementing this.
 */
export interface TokenStore {
  /**
   * Retrieves the stored tokens for a given connectionId.
   * @param connectionId - The unique identifier for a connection.
   * @throws {TokenNotFoundError} - If no tokens are found for the given connectionId.
   * @returns A promise that resolves to the stored tokens.
   */
  getTokens( connectionId: string ): Promise<StoredTokens>;

  /**
   * Persists tokens for a given connectionId — called every time the
   * engine refreshes, since the refresh token rotates on every use and
   * the old one stops working the moment a new one is issued.
   * @param connectionId - The unique identifier for a connection.
   * @param tokens - The tokens to persist.
   */
  saveTokens( connectionId: string, tokens: StoredTokens ): Promise<void>;
}


export interface TokenRefresher {
    /**
    * 
    * @param refreshToken - a stale token that is used to get fresh new token from a specific provider (i.e. quickbooks)
    * @returns {Promise<string>} - returns a fresh set of tokens (access and refresh token)
    */
    refresh( refreshToken: string ): Promise<StoredTokens>;
}


export class InMemoryTokenStore implements TokenStore {
    private tokens = new Map<string, StoredTokens>();

    async getTokens(connectionId: string): Promise<StoredTokens> {
        const tokens = this.tokens.get( connectionId );
        if( !tokens ) {
            throw new TokenNotFoundError(`No tokens found for connectionId: ${connectionId}`, connectionId);
        }

        return tokens;
    }

    async saveTokens( connectionId: string, tokens: StoredTokens ): Promise<void> {
        this.tokens.set( connectionId, tokens );
    }
}

export class TokenNotFoundError extends Error {
    readonly connectionId: string;

    constructor( message: string, connectionId: string ) {
        super( message );
        this.name = "TokenNotFoundError";
        this.connectionId = connectionId;
    }
}