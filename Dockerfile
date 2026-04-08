# Use an official Node.js runtime as a parent image
FROM node:18-alpine

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install application dependencies
# Using ci (clean install) is generally recommended for reproducible builds
RUN npm install

# Copy the rest of the application code to the working directory
COPY . .

# Expose the port the app runs on
EXPOSE 3000

# Define environment variables (Can be overridden when running the container)
ENV NODE_ENV=production

# Command to run the application
CMD ["node", "server.js"]