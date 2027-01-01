const bcrypt = require("bcryptjs");
const sgMail = require("@sendgrid/mail");

const User = require("../models/user");

const { SENDGRID_API_KEY } = process.env;
if (SENDGRID_API_KEY) sgMail.setApiKey(SENDGRID_API_KEY);

exports.getSignup = (req, res, next) => {
  const message = req.flash("error")[0];
  res.render("auth/signup", {
    path: "/signup",
    title: "Sign Up",
    errorMessage: message
  });
};

exports.postSignup = (req, res, next) => {
  const { email, password, confirmpassword } = req.body;
  User.findOne({ email: email })
    .then(userInfo => {
      if (userInfo) {
        req.flash("error", "Email already exists!");
        return res.redirect("/signup");
      }
      return bcrypt
        .hash(password, 12)
        .then(hashedPassword => {
          const user = new User({
            email: email,
            password: hashedPassword,
            cart: { items: [] }
          });
          return user.save();
        })
        .then(result => {
          res.redirect("/login");
          // const msg = {
          //   to: email,
          //   from: "shop@avadhutthorat.io",
          //   subject: "Welcome to avadhutthorat.io",
          //   text: "Successfully signed up!",
          //   html: "<strong>Jai Shri Ram</strong>"
          // };
          // sgMail.send(msg);
          if (!SENDGRID_API_KEY) return;
          return sgMail.send({
            to: email,
            from: "shop@node-complete.com",
            subject: "Signup succeeded!",
            html: "<h1>You successfully signed up!</h1>"
          });
        })
        .catch(err => console.log(err));
    })
    .catch(err => console.log(err));
};
exports.getLogin = (req, res, next) => {
  const message = req.flash("error")[0];
  res.render("auth/login", {
    path: "/login",
    title: "Log In",
    errorMessage: message
  });
};

exports.postLogin = (req, res, next) => {
  const { email, password } = req.body;
  User.findOne({ email: email })
    .then(user => {
      if (!user) {
        req.flash("error", "Incorrect email or password");
        return res.redirect("/login");
      }
      bcrypt.compare(password, user.password).then(doMatch => {
        if (doMatch) {
          req.session.user = { _id: user._id.toString() };
          req.session.isLoggedIn = true;
          return req.session.save(err => {
            res.redirect("/");
          });
        }
        res.redirect("/login");
      });
    })
    .catch(err => console.log(err));
};

exports.getLogout = (req, res, next) => {
  req.session.destroy(err => {
    console.log(err);
    res.redirect("/login");
  });
};

exports.passwordReset = (req, res, next) => {
  const message = req.flash("error")[0];
  res.render("auth/reset", {
    path: "/reset",
    title: "Reset Password",
    errorMessage: message
  });
};
