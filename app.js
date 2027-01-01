require("dotenv").config();

const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const mongoose = require("mongoose");
const session = require("express-session");
const MongodbStore = require("connect-mongodb-session")(session);
const { csrfSync } = require("csrf-sync");
const flash = require("connect-flash");

const rootDir = require("./utils/path");
const adminRouter = require("./routes/admin");
const shopRouter = require("./routes/shop");
const authRouter = require("./routes/auth");
const errorController = require("./controllers/error");

const User = require("./models/user");

const { MONGODB_URI, SESSION_SECRET } = process.env;
if (!MONGODB_URI || !SESSION_SECRET) {
  throw new Error("Set MONGODB_URI and SESSION_SECRET (see .env.example)");
}

const app = express();

const store = new MongodbStore({
  uri: MONGODB_URI,
  collection: "sessions"
});

const { csrfSynchronisedProtection: csrfProtection, generateToken } = csrfSync({
  getTokenFromRequest: req => req.body && req.body._csrf
});
app.set("view engine", "pug"); // configuring pug for express
app.set("views", "views"); // will look for view in views folder

app.use(express.static(path.join(__dirname, "public")));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: store
  })
);

app.use(csrfProtection);
app.use(flash());
app.use((req, res, next) => {
  if (!req.session.user) return next();
  User.findById(req.session.user._id)
    .then(user => {
      req.user = user;
      next();
    })
    .catch(err => console.log(err));
});
app.use((req, res, next) => {
  res.locals.isAuthenticated = req.session.isLoggedIn;
  res.locals.csrfToken = generateToken(req);
  next();
});
app.use(authRouter);
app.use("/admin", adminRouter);
app.use(shopRouter);

app.use(errorController.get404Page);

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    app.listen(3000);
  })
  .catch(err => console.log(`Not connected to database - ${err}`));
