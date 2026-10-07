let enterButton = document.getElementById('enter-button');
enterButton.addEventListener('click', function () {
    let titlePage = document.getElementById('title-page');
    let mainPage = document.getElementById('birthday-page');
    let music = document.getElementById('background-music');

    titlePage.style.display = 'none';
    mainPage.style.display = 'block';
   
    music.play();
})


//need async in order for the info to reach the button
const apiURL = "animation.json";

async function getDatawithAsync(){
    //i needed to use await  function since the button needs to wait for all the information to populte first
   let response = await fetch(apiURL);
   let data = await response.json();
   console.log(data.films);
   console.log("end of function")

   //creates the button "click" event 
    let button = document.getElementById('film-button')
    button.addEventListener('click', function () {
        // console.log("button was clicked");
        // console.log(randomFilm);

// this is where the button find the random movie
    let filmArray = data.films
    let randomNumber = Math.floor(Math.random() * filmArray.length);
    //this is where we define what the movie is so we can pull it from the API
    let randomFilm = data.films[randomNumber];

    //this is how we populate all the details of the film
    let titleElement = document.getElementById('f-name');
    titleElement.innerHTML = randomFilm.title;

    let directorElement = document.getElementById('f-director');
    directorElement.innerHTML = "Director:  " + randomFilm.director;

    let dateElement = document.getElementById('f-date');
    dateElement.innerHTML = "Release Date:  " + randomFilm.release_date;

    let timeElement = document.getElementById('f-time');
    timeElement.innerHTML = "Run-Time:  " + randomFilm.running_time + " minutes";

    let descElement = document.getElementById('f-desc');
    descElement.innerHTML = randomFilm.description;

    let posterElement = document.getElementById('f-poster');
    posterElement.src = randomFilm.movie_banner;
                // let imgElement = document.getElementById('p-img');
                // imgElement.src = data.sprites.front_default;

        })
    }

console.log("this is from before calling the function")
getDatawithAsync();





