# Courier Management System

A full-stack web application for managing courier operations, including parcel tracking, pickup scheduling and delivery management.

**Task ID:** DAS015422
**Domain:** Web Development (Full Stack)
**Developed by:** Moksha S

## Features

- **User and admin login:** secure registration and login for customers and admins
- **Parcel tracking:** track a parcel by tracking ID (booked, picked up, in transit, out for delivery, delivered)
- **Pickup scheduling:** book a pickup by choosing date, time slot and address
- **Delivery management:** admins assign couriers and update delivery status
- **Booking history:** users can view all their past and current bookings
- **Admin dashboard:** monitor and manage all parcels and orders
- **Responsive design:** works on desktop, tablet and mobile

## Technologies Used

- **Front end:** HTML, CSS, JavaScript
- **Back end:** Node.js / PHP
- **Database:** MySQL / MongoDB
- **Tools:** Visual Studio Code, Git, GitHub

## Project Structure

```
courier-management-system/
├── public/          # HTML, CSS, JS, images
├── server/          # Back-end logic and routes
├── database/        # Database schema / SQL file
└── README.md
```

## Installation and Setup

1. Clone the repository
   ```bash
   git clone https://github.com/your-username/courier-management-system.git
   cd courier-management-system
   ```
2. Install dependencies
   ```bash
   npm install
   ```
3. Set up the database by importing the schema from the `database` folder and updating the connection details in the config file.
4. Start the application
   ```bash
   npm start
   ```
5. Open `http://localhost:3000` in your browser.

## Usage

1. Register or log in as a user.
2. Book a pickup with the parcel and address details.
3. Use the tracking ID to check the parcel status.
4. Admins log in to assign couriers and update delivery status.

## Learning Outcomes

- Designing responsive web pages with HTML, CSS and JavaScript
- Building server-side logic and connecting it to a database
- Implementing CRUD operations and user authentication
- Using Git and GitHub for version control

## Future Improvements

- Email/SMS notifications for status updates
- Live map tracking
- Online payment integration

## Author

**Moksha S** 
