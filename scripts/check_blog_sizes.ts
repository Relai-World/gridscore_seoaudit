
import fs from 'fs';

const dataFilePath = '/Users/rishikapatel/Desktop/Relai.blogposts.json';
console.log(`Checking sizes in ${dataFilePath}...`);

try {
    const fileContent = fs.readFileSync(dataFilePath, 'utf-8');
    let blogs = JSON.parse(fileContent);

    if (!Array.isArray(blogs)) {
        blogs = [blogs];
    }

    console.log(`Total posts: ${blogs.length}`);

    let hugePosts = 0;
    let maxBytes = 0;

    blogs.forEach((blog, index) => {
        const size = JSON.stringify(blog).length;
        if (size > maxBytes) maxBytes = size;
        if (size > 5 * 1024 * 1024) { // > 5MB
            console.log(`Post #${index} (_id: ${blog._id?.$oid || blog._id}) is ${(size / 1024 / 1024).toFixed(2)} MB`);
            hugePosts++;
        }
    });

    console.log(`\nMax post size: ${(maxBytes / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Posts > 5MB: ${hugePosts}`);

} catch (e) {
    console.error(e);
}
