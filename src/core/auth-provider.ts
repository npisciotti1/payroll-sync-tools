import { TokenStore, StoredTokens } from './token-store';


export class AuthProvider {
    private refreshesInFlight: Map<string, Promise<StoredTokens>>

    constructor( 
        private tokenStore: TokenStore, 
        private refreshTokens: ( refreshToken: string ) => Promise <StoredTokens>
    ) {
        this.tokenStore = tokenStore;
        this.refreshesInFlight = new Map<string, Promise<StoredTokens>>;
    }

    async getAccessToken( connectionId: string ): Promise<string> {
        const storedTokens = await this.tokenStore.getTokens( connectionId )

        if( storedTokens == null ) {
            throw new ReauthorizationRequiredError( 'Error getting a proper access token', connectionId );
        }

        //Check if the token expires in the next 60 seconds
        const REFRESH_BUFFER_MS = 60_000;
        const needsRefresh = Date.now() + REFRESH_BUFFER_MS >= storedTokens.accessTokenExpiresAt;

        //If the token is good, return it
        if( !needsRefresh )
            return storedTokens.accessToken;

        //Otherwise, check if there's a pending request in progress
        let pendingRequest = this.refreshesInFlight.get( connectionId );

        if( !pendingRequest ) {

            pendingRequest = (async () => {

                //double-check the token store for any previously updated refreshes that may have occurred during this request
                const recheckedTokens = await this.tokenStore.getTokens( connectionId );
                
                if( recheckedTokens == null ) {
                    throw new ReauthorizationRequiredError( 'Error getting a proper access token', connectionId );
                }

                //If the recheck of the tokens results in non-expired, return them
                const tokensNowValid = Date.now() + REFRESH_BUFFER_MS < recheckedTokens.accessTokenExpiresAt;

                if( tokensNowValid ) {
                    return recheckedTokens;
                }

                //Note we still use the rechecked token here (since it would be most recent)
                const freshRequest = await this.refreshTokens( recheckedTokens.refreshToken );
                await this.tokenStore.saveTokens( connectionId, freshRequest )
                return freshRequest;
            })()
            .finally( () => { this.refreshesInFlight.delete( connectionId )})

            this.refreshesInFlight.set( connectionId, pendingRequest );
        }

        const freshTokens = await pendingRequest;
        return freshTokens.accessToken;
        
    }

}

export class ReauthorizationRequiredError extends Error {
    readonly connectionId: string;

    constructor( message: string, connectionId: string ) {
        super( message );
        this.name = "ReauthorizationRequiredError";
        this.connectionId = connectionId;
    }
}