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
    jwtSecret: '244dd572412a565c0bb769787758b31684d6a43c31ba094a02244e754e727332',
  },
};
