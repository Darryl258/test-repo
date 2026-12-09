// App configuration.
// NOTE: every credential in this repository is FAKE, generated at random to
// test GitGuardian secret detection. None of them grant access to anything.

module.exports = {
  port: process.env.PORT || 3000,

  database: {
    url: process.env.DATABASE_URL ||
      'postgres://chess_admin:aqal1dI59upzwZBG9BH77Qmf@db.chess-prod.internal:5432/chess',
  },

  session: {
    // Rotated: the old hard-coded secret was revoked. Set JWT_SECRET in the environment.
    jwtSecret: process.env.JWT_SECRET,
  },
};
