
import { AuthProvider, ReauthorizationRequiredError } from "./auth";
import { TokenStore, TokenNotFoundError, TokenRefresher, StoredTokens } from "./token-store";


export class ManagedAuthProvider implements AuthProvider {
    private tokenStore: TokenStore;
    private tokenRefresher: TokenRefresher;
    private refreshesInFlight: Map<string, Promise<StoredTokens>>;

    constructor( tokenRefresher: TokenRefresher, tokenStore: TokenStore ) {
        this.tokenStore = tokenStore;
        this.tokenRefresher = tokenRefresher;
        this.refreshesInFlight = new Map<string, Promise<StoredTokens>> //Used to prevent race conditions and multiple refreshes (when new access token needed)
    }

    async getAccessToken( connectionId: string ): Promise<string> {
        try {
            const storedTokens = await this.tokenStore.getTokens( connectionId )

            //Check if the token expires in the next 60 seconds
            const REFRESH_BUFFER_MS = 60_000;
            const needsRefresh = Date.now() + REFRESH_BUFFER_MS >= storedTokens.accessTokenExpiresAt;

            //If the token is good, return it
            if( !needsRefresh )
                return storedTokens.accessToken;

            //Otherwise check if there's any calls to refresh an access token already underway
            let pendingRequest = this.refreshesInFlight.get( connectionId );

            //If no pending request found, make a new one
            if( !pendingRequest ) {

                //Wrapping both the refresh request and saving of token as a single promise and immediately invoking it
                pendingRequest = ( async () => {
                    const freshRequest = await this.performRefresh( storedTokens.refreshToken );
                    await this.tokenStore.saveTokens( connectionId, freshRequest );
                    return freshRequest;
                })();

                //Save the pending promise in our array of pending requests, delete when it resolves
                this.refreshesInFlight.set( connectionId, pendingRequest );
                pendingRequest.finally( () => this.refreshesInFlight.delete( connectionId ));
            }

            const freshTokens = await pendingRequest;
            return freshTokens.accessToken;
        }
        catch(err) {
            if( err instanceof TokenNotFoundError ) {
                throw new ReauthorizationRequiredError( 'Error getting a proper access token', connectionId )
            }

            throw err;
        }

    }

    // TODO: once this calls the real QuickBooks refresh endpoint, a rejected
    // refresh (e.g. revoked refresh token) should also surface as a
    // ReauthorizationRequiredError in getAccessToken's catch block above —
    // right now only TokenNotFoundError triggers that translation.
    private async performRefresh( refreshToken: string ): Promise<StoredTokens> {
        // return {
        //     accessToken: 'lol123',
        //     refreshToken: 'refreshToken123',
        //     accessTokenExpiresAt: Date.now() + 100_000
        // }

        return this.tokenRefresher.refresh( refreshToken )
    }
}