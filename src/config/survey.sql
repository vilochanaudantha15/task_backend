-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 21, 2025 at 07:01 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `survey`
--

-- --------------------------------------------------------

--
-- Table structure for table `branches`
--

CREATE TABLE `branches` (
  `id` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `gradient_start` varchar(20) DEFAULT NULL,
  `gradient_end` varchar(20) DEFAULT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `branches`
--

INSERT INTO `branches` (`id`, `name`, `description`, `gradient_start`, `gradient_end`, `icon`, `created_at`) VALUES
('bmhpp', 'BMHPP', 'Biomass & Manufacturing Hydropower Plant', '#f59e0b', '#fbbf24', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('dmhpp', 'DMHPP', 'Diesel & Hydropower Plant Management', '#3b82f6', '#8b5cf6', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('kmhpp', 'KMHPP', 'Kandy Manufacturing & Hydropower Plant', '#10b981', '#34d399', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('memp', 'MEMP', 'Manufacturing Equipment Management Platform', '#06b6d4', '#3b82f6', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('scalp', 'SCALP', 'Supply Chain & Logistics Platform', '#8b5cf6', '#d946ef', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('sle', 'SLE', 'Strategic Logistics & Engineering', '#10b981', '#22c55e', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('sle-hr', 'SLE HR', 'Strategic Logistics & Engineering - Human Resources', '#ef4444', '#f87171', 'HiOutlineLightningBolt', '2025-12-18 06:25:52'),
('solar', 'Solar', 'Solar Energy Production & Management', '#f59e0b', '#f97316', 'HiOutlineLightningBolt', '2025-12-18 06:25:52');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `icon` varchar(50) DEFAULT NULL,
  `color` varchar(20) DEFAULT NULL,
  `gradient_start` varchar(20) DEFAULT NULL,
  `gradient_end` varchar(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `description`, `icon`, `color`, `gradient_start`, `gradient_end`, `created_at`) VALUES
('electrical', 'Electrical Equipments', 'Transformers, generators, switchgear, circuit breakers, and other electrical componentssss', 'HiOutlineLightningBolt', '#3b82f6', '#3b82f6', '#8b5cf6', '2025-12-18 06:26:03'),
('furniture', 'Furniture', 'Office desks, chairs, cabinets, conference tables, and storage units', 'FiHome', '#f59e0b', '#f59e0b', '#fbbf24', '2025-12-18 06:26:03'),
('machine-tools', 'Machine Tools', 'Lathes, milling machines, drills, grinders, and other industrial machinery', 'FiTool', '#10b981', '#10b981', '#34d399', '2025-12-18 06:26:03'),
('other', 'Other', 'Miscellaneous items, consumables, safety equipment, and general supplies', 'FiPackage', '#8b5cf6', '#8b5cf6', '#d946ef', '2025-12-18 06:26:03');

-- --------------------------------------------------------

--
-- Table structure for table `items`
--

CREATE TABLE `items` (
  `id` int(11) NOT NULL,
  `branch_id` varchar(50) NOT NULL,
  `category_id` varchar(50) NOT NULL,
  `item_name` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 0,
  `item_condition` enum('new','like-new','good','fair','poor') DEFAULT 'new',
  `added_by` int(11) DEFAULT NULL,
  `last_updated` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `items`
--

INSERT INTO `items` (`id`, `branch_id`, `category_id`, `item_name`, `description`, `quantity`, `item_condition`, `added_by`, `last_updated`, `created_at`) VALUES
(1, 'bmhpp', 'furniture', 'bed', 'f', 3, 'new', 1, '2025-12-18 10:40:58', '2025-12-18 10:40:58'),
(2, 'bmhpp', 'machine-tools', 'trtr', 'gf', 43, 'good', 1, '2025-12-18 10:42:07', '2025-12-18 10:42:07'),
(3, 'dmhpp', 'furniture', 'chair', 'bfglkdms', 6, 'new', 1, '2025-12-19 05:57:17', '2025-12-19 05:57:17'),
(4, 'bmhpp', 'furniture', 'wewe', 'mm', 7, 'new', 1, '2025-12-19 06:51:55', '2025-12-19 06:51:55'),
(5, 'dmhpp', 'furniture', 'Dressing table ', 'dressing table ', 67, 'new', 1, '2025-12-20 17:32:57', '2025-12-20 17:32:57');

-- --------------------------------------------------------

--
-- Table structure for table `item_images`
--

CREATE TABLE `item_images` (
  `id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `image_path` varchar(255) NOT NULL,
  `is_primary` tinyint(1) DEFAULT 0,
  `uploaded_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `item_images`
--

INSERT INTO `item_images` (`id`, `item_id`, `image_path`, `is_primary`, `uploaded_at`) VALUES
(1, 1, '/uploads/images-1766054458842-418957341.webp', 1, '2025-12-18 10:40:58'),
(2, 2, '/uploads/images-1766054527613-171579760.png', 1, '2025-12-18 10:42:07'),
(3, 2, '/uploads/images-1766054527623-288232689.png', 0, '2025-12-18 10:42:07'),
(4, 3, '/uploads/images-1766123837000-260486688.png', 1, '2025-12-19 05:57:17'),
(5, 4, '/uploads/images-1766127115768-475727081.png', 1, '2025-12-19 06:51:55');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `mobile` varchar(15) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `userType` enum('user','admin') DEFAULT 'user',
  `role` enum('admin','manager','staff') DEFAULT 'staff',
  `isManager` tinyint(1) DEFAULT 0,
  `branch_id` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `mobile`, `password`, `userType`, `role`, `isManager`, `branch_id`, `created_at`) VALUES
(1, 'P M Indrachapa', 'vilo2@gmail.com', '0704756072', '$2b$10$B/iR2QMQKLcwjX2Oh3E/SePCWjGKlX5QP58DID7p/bi98mTaYqkMm', 'user', 'staff', 0, NULL, '2025-12-17 07:52:10');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `branches`
--
ALTER TABLE `branches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `items`
--
ALTER TABLE `items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `branch_id` (`branch_id`),
  ADD KEY `category_id` (`category_id`),
  ADD KEY `added_by` (`added_by`);

--
-- Indexes for table `item_images`
--
ALTER TABLE `item_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `items`
--
ALTER TABLE `items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `item_images`
--
ALTER TABLE `item_images`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `items`
--
ALTER TABLE `items`
  ADD CONSTRAINT `items_ibfk_1` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `items_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `items_ibfk_3` FOREIGN KEY (`added_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `item_images`
--
ALTER TABLE `item_images`
  ADD CONSTRAINT `item_images_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
