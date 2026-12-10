

export interface StoredTokens {
    accessToken: string,
    refreshToken: string,
    accessTokenExpiresAt: number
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
  getTokens( connectionId: string ): Promise<StoredTokens | null>;

  /**
   * Persists tokens for a given connectionId — called every time the
   * engine refreshes, since the refresh token rotates on every use and
   * the old one stops working the moment a new one is issued.
   * @param connectionId - The unique identifier for a connection.
   * @param tokens - The tokens to persist.
   */
  saveTokens( connectionId: string, tokens: StoredTokens ): Promise<void>;
}
