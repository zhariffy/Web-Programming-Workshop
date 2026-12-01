-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 30, 2026 at 07:33 AM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `libreschool: library digital learning system`
--

-- --------------------------------------------------------

--
-- Table structure for table `book_catalog`
--

CREATE TABLE `book_catalog` (
  `Book_id` int(11) NOT NULL,
  `Tittle` varchar(200) NOT NULL,
  `Author` varchar(120) NOT NULL,
  `ISBN` varchar(20) DEFAULT NULL,
  `Category` varchar(60) NOT NULL,
  `Rack_location` varchar(50) NOT NULL,
  `Total_quantity` int(11) NOT NULL,
  `Available_quantity` int(11) NOT NULL,
  `Record_status` varchar(20) NOT NULL DEFAULT 'Active'
) ;

-- --------------------------------------------------------

--
-- Table structure for table `facilities`
--

CREATE TABLE `facilities` (
  `Facility_id` int(11) NOT NULL,
  `Name` varchar(100) NOT NULL,
  `Type` varchar(50) NOT NULL,
  `Available_status` varchar(20) NOT NULL DEFAULT 'Available',
  `Approved_slot_configuration` text NOT NULL
) ;

-- --------------------------------------------------------

--
-- Table structure for table `facility_reservation`
--

CREATE TABLE `facility_reservation` (
  `Booking_id` int(11) NOT NULL,
  `User_id` int(11) NOT NULL,
  `Facility_id` int(11) NOT NULL,
  `Start_time` datetime NOT NULL,
  `End_time` datetime NOT NULL,
  `Booking_status` varchar(20) NOT NULL DEFAULT 'Active'
) ;

-- --------------------------------------------------------

--
-- Table structure for table `fine_payment`
--

CREATE TABLE `fine_payment` (
  `Fine_id` int(11) NOT NULL,
  `Loan_id` int(11) NOT NULL,
  `Overdue_days` int(11) NOT NULL DEFAULT 0,
  `Amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `Payment_status` varchar(20) NOT NULL DEFAULT 'Unpaid'
) ;

-- --------------------------------------------------------

--
-- Table structure for table `loan_transaction`
--

CREATE TABLE `loan_transaction` (
  `Loan_id` int(11) NOT NULL,
  `User_id` int(11) NOT NULL,
  `Book_id` int(11) NOT NULL,
  `Checkout_date` date NOT NULL,
  `Due_date` date NOT NULL,
  `Return_date` date DEFAULT NULL,
  `Renewal_count` int(11) NOT NULL DEFAULT 0,
  `Status` varchar(20) NOT NULL DEFAULT 'Active'
) ;

-- --------------------------------------------------------

--
-- Table structure for table `user`
--

CREATE TABLE `user` (
  `User_id` int(11) NOT NULL,
  `Name` varchar(100) NOT NULL,
  `User_type` varchar(20) NOT NULL,
  `Role` varchar(20) NOT NULL,
  `Credentials_hash` varchar(255) NOT NULL,
  `Contact` varchar(100) DEFAULT NULL,
  `Account_Status` varchar(20) NOT NULL DEFAULT 'Active'
) ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `book_catalog`
--
ALTER TABLE `book_catalog`
  ADD PRIMARY KEY (`Book_id`);

--
-- Indexes for table `facilities`
--
ALTER TABLE `facilities`
  ADD PRIMARY KEY (`Facility_id`);

--
-- Indexes for table `facility_reservation`
--
ALTER TABLE `facility_reservation`
  ADD PRIMARY KEY (`Booking_id`),
  ADD KEY `fk_reservation_user` (`User_id`),
  ADD KEY `fk_reservation_facility` (`Facility_id`);

--
-- Indexes for table `fine_payment`
--
ALTER TABLE `fine_payment`
  ADD PRIMARY KEY (`Fine_id`),
  ADD KEY `fk_fine_loan` (`Loan_id`);

--
-- Indexes for table `loan_transaction`
--
ALTER TABLE `loan_transaction`
  ADD PRIMARY KEY (`Loan_id`),
  ADD KEY `fk_loan_user` (`User_id`),
  ADD KEY `fk_loan_book` (`Book_id`);

--
-- Indexes for table `user`
--
ALTER TABLE `user`
  ADD PRIMARY KEY (`User_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `facility_reservation`
--
ALTER TABLE `facility_reservation`
  ADD CONSTRAINT `fk_reservation_facility` FOREIGN KEY (`Facility_id`) REFERENCES `facilities` (`Facility_id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_reservation_user` FOREIGN KEY (`User_id`) REFERENCES `user` (`User_id`) ON UPDATE CASCADE;

--
-- Constraints for table `fine_payment`
--
ALTER TABLE `fine_payment`
  ADD CONSTRAINT `fk_fine_loan` FOREIGN KEY (`Loan_id`) REFERENCES `loan_transaction` (`Loan_id`) ON UPDATE CASCADE;

--
-- Constraints for table `loan_transaction`
--
ALTER TABLE `loan_transaction`
  ADD CONSTRAINT `fk_loan_book` FOREIGN KEY (`Book_id`) REFERENCES `book_catalog` (`Book_id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_loan_user` FOREIGN KEY (`User_id`) REFERENCES `user` (`User_id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
