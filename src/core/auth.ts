

export interface AuthProvider {

    /**
    * Retrieves an access token for a given connectionId
    *
    * @param {string} connectionId - The unique identifier for any db connection.
    * @returns {Promise<string>} - A promise that resolves to the access token.
    * @throws {ReauthorizationRequiredError} - If the connection is missing or token retrieval fails
    * 
    * @example
    * const token = await provider.getAccessToken("quickbooks-connection-123");
    */
    getAccessToken( connectionId: string ): Promise<string>
}

/**
 * Thrown when no usable access token is available for a connection and the
 * user needs to go through the OAuth flow for it. This covers two distinct
 * situations under one error, since both call for the same corrective
 * action from the consuming app:
 *
 * - A previously working connection whose tokens were revoked or lost
 *   (a real "re"-authorization).
 * - A connectionId that was never authorized in the first place (there's
 *   no "re" about it, but the app's response is identical: send the user
 *   through the OAuth flow for this connection).
 */
export class ReauthorizationRequiredError extends Error {
    readonly connectionId: string;

    constructor( message: string, connectionId: string ) {
        super( message );
        this.name = "ReauthorizationRequiredError";
        this.connectionId = connectionId;
    }
}