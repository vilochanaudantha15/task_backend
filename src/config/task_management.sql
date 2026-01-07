-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 07, 2026 at 06:20 PM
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
-- Database: `task_management`
--

-- --------------------------------------------------------

--
-- Table structure for table `branches`
--

CREATE TABLE `branches` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `code` varchar(10) DEFAULT NULL,
  `color` varchar(7) DEFAULT NULL,
  `icon` varchar(10) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `manager_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `branches`
--

INSERT INTO `branches` (`id`, `name`, `code`, `color`, `icon`, `description`, `manager_id`, `created_at`, `updated_at`) VALUES
(1, 'Head Office', 'HO', '#4F46E5', '🏢', 'Main headquarters', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(2, 'DMHPP', 'DM', '#10B981', '⚡', 'Dhakari Madi Hydro Power Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(3, 'KMHPP', 'KM', '#F59E0B', '🌋', 'Kaligandaki Hydro Power Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(4, 'BMHPP', 'BM', '#EF4444', '🏭', 'Bheri Hydro Power Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(5, 'MEMP', 'ME', '#8B5CF6', '⚙️', 'Maintenance Engineering Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(6, 'SCALP', 'SC', '#06B6D4', '🔧', 'Special Construction Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59'),
(7, 'SOLAR', 'SO', '#F97316', '☀️', 'Solar Energy Project', NULL, '2026-01-06 04:52:59', '2026-01-06 04:52:59');

-- --------------------------------------------------------

--
-- Table structure for table `tasks`
--

CREATE TABLE `tasks` (
  `id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text DEFAULT NULL,
  `branch_id` int(11) NOT NULL,
  `assigned_to` int(11) NOT NULL,
  `assigned_by` int(11) NOT NULL,
  `status` enum('pending','in-progress','completed') DEFAULT 'pending',
  `priority` enum('low','medium','high') DEFAULT 'medium',
  `deadline` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `completed_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `tasks`
--

INSERT INTO `tasks` (`id`, `title`, `description`, `branch_id`, `assigned_to`, `assigned_by`, `status`, `priority`, `deadline`, `created_at`, `updated_at`, `completed_at`) VALUES
(1, 'hhhhdwefdw', 'fergfefreeerer', 4, 1, 1, 'completed', 'medium', '2026-01-18', '2026-01-06 05:27:50', '2026-01-06 11:42:56', '2026-01-06 07:12:23'),
(2, 'Cooking.', 'Prepare the lunch for engineers', 5, 2, 1, 'completed', 'high', '2026-01-26', '2026-01-06 05:31:23', '2026-01-06 07:18:03', '2026-01-06 07:18:03'),
(3, 'Go to DMHPP', 'df', 5, 1, 1, 'in-progress', 'medium', '2026-01-07', '2026-01-06 07:01:38', '2026-01-06 09:20:30', '2026-01-06 09:15:57');

-- --------------------------------------------------------

--
-- Table structure for table `task_comments`
--

CREATE TABLE `task_comments` (
  `id` int(11) NOT NULL,
  `task_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `comment` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
(1, 'Vilochana Indrachapa', 'pmvilochanaindrachapa@gmail.com', '0772345632', '$2b$10$Eehm.Hj1HzYnz7HrK6g8HeHOE3DGRJbEsfvilnKuLHAe6qq5qCOzS', 'user', 'staff', 0, NULL, '2026-01-06 04:33:53'),
(2, 'Jinudi Chathusha', 'jinudi.sle@gmail.com', '+94704756072', '$2b$10$cWdyr2An4HKu.8FgmE3kauT3VMAfqkaXo64IxYhXH2ePj9aTBLEM.', 'user', 'staff', 0, NULL, '2026-01-06 05:30:59');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `branches`
--
ALTER TABLE `branches`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `idx_name` (`name`),
  ADD KEY `idx_code` (`code`);

--
-- Indexes for table `tasks`
--
ALTER TABLE `tasks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `assigned_by` (`assigned_by`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_priority` (`priority`),
  ADD KEY `idx_deadline` (`deadline`),
  ADD KEY `idx_branch` (`branch_id`),
  ADD KEY `idx_assigned_to` (`assigned_to`);

--
-- Indexes for table `task_comments`
--
ALTER TABLE `task_comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_task_id` (`task_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `branches`
--
ALTER TABLE `branches`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `tasks`
--
ALTER TABLE `tasks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `task_comments`
--
ALTER TABLE `task_comments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `tasks`
--
ALTER TABLE `tasks`
  ADD CONSTRAINT `tasks_ibfk_1` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tasks_ibfk_2` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tasks_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `task_comments`
--
ALTER TABLE `task_comments`
  ADD CONSTRAINT `task_comments_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `task_comments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
