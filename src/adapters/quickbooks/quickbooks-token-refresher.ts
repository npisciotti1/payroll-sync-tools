import { TokenRefresher } from "../../core/token-store";
import { StoredTokens } from "../../core/token-store";


interface QuickBooksTokenResponse {
    access_token: string,
    refresh_token: string,
    expires_in: number
}

//This is a default, can be overridden;
const QUICKBOOKS_TOKEN_ENDPOINT = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";

export class QuickbooksTokenRefresher implements TokenRefresher {
    private clientId: string;
    private clientSecret: string;
    private endpoint: string;

    constructor( clientId: string, clientSecret: string, endpoint: string = QUICKBOOKS_TOKEN_ENDPOINT ) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.endpoint = endpoint;


    }


    async refresh( refreshToken: string ): Promise<StoredTokens> {
        try {
            const creds = `${this.clientId}:${this.clientSecret}`;
            const encodedCreds = Buffer.from(creds, 'utf-8').toString('base64');

            const headers = {
                'authorization': `Basic ${encodedCreds}`,
                'content-type': 'application/x-www-form-urlencoded'
            }

            const body = new URLSearchParams({ 
                grant_type: 'refresh_token',
                refresh_token: refreshToken 
            }).toString();


            const response = await fetch( this.endpoint, {
                method: 'POST',
                headers: headers,
                body: body
            })

            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json() as QuickBooksTokenResponse;

            return {
                accessToken: data.access_token,
                refreshToken: data.refresh_token,
                accessTokenExpiresAt: Date.now() + data.expires_in * 1000
            };
        }

        catch( e ) {
            throw new Error(`Error getting a refresh token from quickbooks: ${e}`)
        }


    }
}