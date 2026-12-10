import { AuthProvider } from "../core/auth-provider.js";
import { TokenStore, StoredTokens } from '../core/token-store.js';


interface QuickBooksTokenResponse {
    access_token: string,
    refresh_token: string,
    expires_in: number
}

//This is a default, can be overridden;
const QUICKBOOKS_TOKEN_ENDPOINT = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";

export class QuickbooksAdapter {
    private AuthProvider: AuthProvider;

    constructor(
        tokenStore: TokenStore,
        private tokenEndpoint: string = QUICKBOOKS_TOKEN_ENDPOINT,
        //this.isManagingTokens = isManagingTokens
        private clientId: string,
        private clientSecret: string
    ) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.AuthProvider = new AuthProvider( 
            tokenStore, (refreshToken) => this.refreshQuickbooksAccessToken( refreshToken ) );

    }

    //This is for 'managed token' mode, will fetch a new access token and store it locally;
    private async refreshQuickbooksAccessToken( refreshToken: string ): Promise<StoredTokens> {
        try {
            const creds = `${this.clientId}:${this.clientSecret}`
            const encodedCreds = Buffer.from( creds, 'utf-8' ).toString('base64');

            const headers = {
                'authorization': `Basic ${encodedCreds}`,
                'content-type': 'application/x-www-form-urlencoded'
            }

            const body = new URLSearchParams({ 
                grant_type: 'refresh_token',
                refresh_token: refreshToken 
            }).toString();

            const response = await fetch( this.tokenEndpoint, {
                    method: 'POST',
                    headers,
                    body
            })

            const data = await response.json() as QuickBooksTokenResponse;

            return {
                accessToken: data.access_token,
                refreshToken: data.refresh_token,
                accessTokenExpiresAt: Date.now() + data.expires_in * 1000
            }
        }
        catch( e ) {
            throw new Error(`Error refreshing quickbooks access token: ${e}`);
        }
    }
}

