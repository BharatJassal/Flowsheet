
# Flowsheet

Flowsheet is a hands free music reader designed for musicians. By using real time facial recognition and head movement, Flowsheet automatically turns pages without taking your hands off of your instrument!

![Status](https://img.shields.io/badge/status-complete-green)
![Last Commit](https://img.shields.io/github/last-commit/BharatJassal/Flowsheet)
![License](https://img.shields.io/github/license/BharatJassal/Flowsheet)
![Built With](https://img.shields.io/badge/Built%20With-React%20Native-blue)
![Powered by TensorFlow](https://img.shields.io/badge/Powered%20By-TensorFlow-orange)


## Features

- Hands-free page turning triggered by head movements  
- Real-time facial recognition for accurate detection  
- Upload and manage your own PDF sheet music  


## Tech Stack

**React Native** – Framework for building native mobile apps using JavaScript and React  
**TensorFlow.js** – JavaScript library for machine learning and facial landmark detection  
**VisionCamera** – React Native library for real-time camera access and frame processing  
**Supabase** – Backend as a Service for authentication, database, and file storage  
**Node.js & npm** – Runtime and package manager for JavaScript development  


## Live Demo

Check out the FlowSheet live demo at: [https://flowsheet-qafn.vercel.app/](https://flowsheet-qafn.vercel.app/)

## Environment Variables

FlowSheet requires the following environment variables to run properly:

- `REACT_APP_SUPABASE_URL` — Your Supabase project URL  
- `REACT_APP_SUPABASE_ANON_KEY` — Your Supabase anonymous API key  

### Setup

1. Create a `.env` file in the project root  
2. Add your variables.


## Run Locally

Clone the project

```bash
  git clone https://github.com/BharatJassal/Flowsheet.git
```

Go to the project directory

```bash
  cd my-project
```

Install dependencies

```bash
  npm install
```

Start the server

```bash
  npm run start
```


## Feedback

If you have any feedback, please reach out at jassal.bharat18@gmail.com
