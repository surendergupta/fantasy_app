const request = require('supertest');
const express = require('express');
const { Pool } = require('pg');

// 1. Mock PostgreSQL
jest.mock('pg', () => {
    const mPool = {
        query: jest.fn(),
    };
    return { Pool: jest.fn(() => mPool) };
});

// 2. Mock User Service Authentication Middleware
jest.mock('./userService', () => ({
    authenticateToken: (req, res, next) => {
        req.user = { user_id: 1, email: 'player@example.com' };
        next();
    }
}));

const teamRoutes = require('./teamService');

const app = express();
app.use(express.json());
app.use('/api/teams', teamRoutes);

describe('Team Service API', () => {
    let pool;

    beforeEach(() => {
        pool = new Pool();
        jest.clearAllMocks();
    });

    describe('POST /api/teams', () => {
        it('should create a new team successfully', async () => {
            const mockTeam = { team_id: 1, user_id: 1, contest_id: 1, selected_players: [{ player_id: 101 }], total_points: '0.00' };
            pool.query.mockResolvedValueOnce({ rows: [mockTeam] });

            const res = await request(app)
                .post('/api/teams')
                .send({ contest_id: 1, selected_players: [{ player_id: 101 }] });

            expect(res.statusCode).toEqual(201);
            expect(res.body.message).toEqual('Team created successfully');
            expect(res.body.team).toEqual(mockTeam);
        });
    });

    describe('GET /api/teams', () => {
        it('should fetch all teams for the authenticated user', async () => {
            const mockTeams = [{ team_id: 1, contest_id: 1 }, { team_id: 2, contest_id: 2 }];
            pool.query.mockResolvedValueOnce({ rows: mockTeams });

            const res = await request(app).get('/api/teams');

            expect(res.statusCode).toEqual(200);
            expect(res.body.teams).toHaveLength(2);
            expect(res.body.teams).toEqual(mockTeams);
            expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('SELECT * FROM Teams WHERE user_id = $1'), [1]);
        });
    });

    describe('GET /api/teams/:id', () => {
        it('should fetch a specific team by ID if it belongs to the user', async () => {
            const mockTeam = { team_id: 1, user_id: 1, contest_id: 1 };
            pool.query.mockResolvedValueOnce({ rows: [mockTeam] });

            const res = await request(app).get('/api/teams/1');

            expect(res.statusCode).toEqual(200);
            expect(res.body.team).toEqual(mockTeam);
        });

        it('should return 404 if the team is not found or does not belong to the user', async () => {
            pool.query.mockResolvedValueOnce({ rows: [] });

            const res = await request(app).get('/api/teams/999');

            expect(res.statusCode).toEqual(404);
            expect(res.body.error).toEqual('Team not found or unauthorized');
        });
    });

    describe('PUT /api/teams/:id', () => {
        it('should update player selections for an existing team', async () => {
            const mockTeam = { team_id: 1, user_id: 1, selected_players: [{ player_id: 102 }] };
            pool.query.mockResolvedValueOnce({ rows: [mockTeam] });

            const res = await request(app)
                .put('/api/teams/1')
                .send({ selected_players: [{ player_id: 102 }] });

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Team updated successfully');
            expect(res.body.team).toEqual(mockTeam);
        });
    });

    describe('DELETE /api/teams/:id', () => {
        it('should delete a team successfully if it belongs to the user', async () => {
            const mockTeam = { team_id: 1, user_id: 1 };
            pool.query.mockResolvedValueOnce({ rows: [mockTeam] });

            const res = await request(app).delete('/api/teams/1');

            expect(res.statusCode).toEqual(200);
            expect(res.body.message).toEqual('Team deleted successfully');
        });
    });
});