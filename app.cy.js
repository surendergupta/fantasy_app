describe('FantasyPro App E2E Flow', () => {
    beforeEach(() => {
        // Mock the login API request
        cy.intercept('POST', '**/api/users/login', {
            statusCode: 200,
            body: {
                message: 'Login successful',
                token: 'fake-jwt-token',
                user: { user_id: 1, email: 'player@example.com', role: 'registered', wallet_balance: '150.00' }
            }
        }).as('loginRequest');

        // Mock the Dashboard API requests
        cy.intercept('GET', '**/api/payments/transactions', {
            statusCode: 200,
            body: { transactions: [] }
        }).as('getTransactions');

        // Mock the Live Matches API request
        cy.intercept('GET', '**/api/matches/live*', {
            statusCode: 200,
            body: { matches: [], note: 'Mocked matches response' }
        }).as('getMatches');

        // Mock the Players API request for the Team Builder
        cy.intercept('GET', '**/api/players', {
            statusCode: 200,
            body: { players: [
                { player_id: 101, name: 'Virat Kohli', team: 'IND', role: 'Batsman', price: 10 },
                { player_id: 102, name: 'MS Dhoni', team: 'IND', role: 'Wicketkeeper', price: 9 }
            ]}
        }).as('getPlayers');

        // Mock the Leaderboard API request
        cy.intercept('GET', '**/api/contests/*/leaderboard', {
            statusCode: 200,
            body: { contest_id: 1, leaderboard: [
                { rank: 1, team_id: 'TeamA', score: 120 },
                { rank: 2, team_id: 'TeamB', score: 105 }
            ]}
        }).as('getLeaderboard');

        // Visit the app (Update this port if your React app runs on a different one, like 3000 or 5173)
        cy.visit('http://localhost:3000'); 
    });

    it('should display the login screen initially', () => {
        cy.contains('Welcome to FantasyPro');
        cy.contains('Login');
        cy.get('input[type="email"]').should('exist');
        cy.get('input[type="password"]').should('exist');
        cy.contains('button', 'Log In').should('be.visible');
    });

    it('should log in successfully and display the user dashboard', () => {
        cy.get('input[type="email"]').type('player@example.com');
        cy.get('input[type="password"]').type('password123');
        cy.contains('button', 'Log In').click();

        cy.wait('@loginRequest');

        // Verify navigation and dashboard rendered correctly
        cy.contains('🏆 FantasyPro').should('be.visible');
        cy.contains('User Dashboard').should('be.visible');
        cy.contains('₹150.00').should('be.visible'); // Mocked wallet balance
        cy.contains('Manage Wallet').should('be.visible');
    });

    it('should allow the user to navigate through the application tabs', () => {
        // Authenticate
        cy.get('input[type="email"]').type('player@example.com');
        cy.get('input[type="password"]').type('password123');
        cy.contains('button', 'Log In').click();
        cy.wait('@loginRequest');

        // Test Live Matches Tab
        cy.contains('button', 'Live Matches').click();
        cy.contains('Live Matches').should('be.visible');

        // Test Build Team Tab
        cy.contains('button', 'Build Team').click();
        cy.contains('Create Your Team').should('be.visible');

        // Test Leaderboards Tab
        cy.contains('button', 'Leaderboards').click();
        cy.contains('Live Leaderboard').should('be.visible');
    });

    it('should log out the user and return to the login screen', () => {
        // Authenticate
        cy.get('input[type="email"]').type('player@example.com');
        cy.get('input[type="password"]').type('password123');
        cy.contains('button', 'Log In').click();

        // Log out
        cy.contains('button', 'Logout').click();
        cy.contains('Welcome to FantasyPro').should('be.visible');
    });
});