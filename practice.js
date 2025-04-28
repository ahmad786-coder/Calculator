// // function calculate(a, b) {
// //     let sum = a + b;
// //     let subtract = a - b;
// //     let multiply = a * b;
// //     let divide = b !== 0 ? a / b : "Cannot divide by zero";
// //     console.log(`The Values are: Sum = ${sum}, Subtract = ${subtract}, Multiply = ${multiply}, Divide = ${divide}`);
// // }

// // calculate(12, 30);

// // console.log("hello world");

// // let x = "hello world";

// // // Object.method()
// // console.log(x.toUpperCase());
// // console.log(x.toLowerCase());
// // console.log(x.length);

// // let password = "your_password_here";
// // let email = "your_email@example.com";
// // let phone = "1234567890";
// // let age = 25;

// // if (
// //     password.length < 8 || password.length > 20 ||
// //     email.length < 5 || email.length > 50 ||
// //     phone.length < 10 || phone.length > 15 ||
// //     age < 18 || age > 100 ||
// //     !email.includes("@")
// // ) {
// //     console.log("Invalid input");
// // } else {
// //     console.log("Valid input");
// // }

// // console.log(password.length);

// // let number = 12.342;

// // let resp = Math.round(number); // Rounding the number
// // console.log(resp); // Output: 12
// // let resp1 = Math.floor(number); // Rounding down the number
// // console.log(resp1); // Output: 12
// // let resp2 = Math.ceil(number); // Rounding up the number
// // console.log(resp2); // Output: 13

// // document.addEventListener("DOMContentLoaded", function () {
// //     let homebtn = document.getElementById("Home");
// //     console.log(homebtn);
// //     homebtn.addEventListener("click", function () {
// //         console.warn("you are clicking the button");
// //         alert("you are clicking the button");
// //     });
// // });

// //array methods
// let batprices = [1200, 2300, 3400, 4500, 5600, 6700, 7800, 8900, 10000];
// // for each
// batprices.forEach((price) => {
//     // console.log(index);
//     // console.log(element);
//     console.log(price);
// });
// // map
// let batprices1 = batprices.map((price) => {
//     return price * 2;
// });
// //push
// batprices.push(12000);
// console.log(batprices);
// //pop
// batprices.pop();
// console.log(batprices);
// //shift
// batprices.shift();
// console.log(batprices);
// //unshift
// batprices.unshift(1000);
// console.log(batprices);
// // splice
// batprices.splice(2, 2, 2000, 3000);
// console.log(batprices);
// // slice
// let slicedArray = batprices.slice(2, 5);
// console.log(slicedArray);
// // filter
// let filteredArray = batprices.filter((price) => {
//     return price > 5000;
// });
// console.log(filteredArray);
// // reduce
// let reducedValue = batprices.reduce((accumulator, currentValue) => {
//     return accumulator + currentValue;
// }, 0);
// console.log(reducedValue);
// // find
// let foundValue = batprices.find((price) => {
//     return price > 5000;
// });
// console.log(foundValue);
// // findIndex
// let foundIndex = batprices.findIndex((price) => {
//     return price > 5000;
// });
// console.log(foundIndex);
// // every
// let isEveryValueGreaterThan1000 = batprices.every((price) => {
//     return price > 1000;
// });
// console.log(isEveryValueGreaterThan1000);
// // some
// let isSomeValueGreaterThan10000 = batprices.some((price) => {
//     return price > 10000;
// });
// console.log(isSomeValueGreaterThan10000);
// // includes
// let isValueIncluded = batprices.includes(1200);
// console.log(isValueIncluded);
// // indexOf
// let indexOfValue = batprices.indexOf(1200);
// console.log(indexOfValue);
// // lastIndexOf
// let lastIndexOfValue = batprices.lastIndexOf(1200);
// console.log(lastIndexOfValue);
// // entries
// let entries = batprices.entries();
// for (let entry of entries) {
//     console.log(entry);
// }
// //concat
// let batprices2 = [1100, 2200, 3300, 4400, 5500, 6600, 7700, 8800, 9900];
// let concatenatedArray = batprices.concat(batprices2);
// console.log(concatenatedArray);
// //flat
// let nestedArray = [1, 2, [3, 4, [5, 6]]];
// let flattenedArray = nestedArray.flat(2); // Flattening to depth 2
// console.log(flattenedArray);


// //logical operators

// //logical AND operator
// let a = 10;
// let b = 20;
// let c = 30;
// if (a > b && a < c) {
//     console.log("a is greater than b and less than c");

// } else if (a > b && a > c) {
//     console.log("a is greater than both b and c");
// } else {
//     console.log("a is not greater than both b and c");
// }

// //logical OR operator
//     if (a<c || a>b){
//         console.log("a is less than c or a is greater than b");
//     } else {
//         console.log("a is neither less than c nor greater than b");
//     }
// //logical NOT operator
// if (!(a<b)){
//     console.log("a is not less than b");
// }
// else {
//     console.log("a is less than b");
// }

let name = 'M.Ahmad';
let age = 20;
let gender = 'Male';
let isMarried = false;

if (gender === 'Male') {
    console.log(`Mr. ${name} is ${age} years old`);
} else {
    console.log(`${name} is not a single male`);
}


let display = document.getElementById('textinput');
let btn = document.querySelectorAll("button");
let string = '';
let array = Array.from(btn);
btn.forEach((Button) => {
    Button.addEventListener('click', (e) => {
        if (e.target.innerHTML == '=') {
            string = eval(string);
            display.value = string;
        }
        else if (e.target.innerHTML == 'AC') {
            string = '';
            display.value = string;
        } else if (e.target.innerHTML == 'DE') {
            string = string.slice(0, -1);
            display.value = string;
        }
        else {
            string += e.target.innerHTML;
            display.value = string;
        }
    }
    )
})