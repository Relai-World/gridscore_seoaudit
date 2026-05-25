
import fs from 'fs';

const dataFilePath = '/Users/rishikapatel/Desktop/Relai.blogposts.json';

try {
    const fileContent = fs.readFileSync(dataFilePath, 'utf-8');
    let blogs = JSON.parse(fileContent);

    if (!Array.isArray(blogs)) blogs = [blogs];

    // Check index 231 (last one?)
    if (blogs.length > 231) {
        const blog = blogs[231]; // 232 posts, so index 231 is valid
        console.log(`Inspecting Post #${231} (_id: ${blog._id?.$oid || blog._id})`);

        console.log('Title length:', blog.title?.length);
        console.log('Content length:', blog.content?.length);
        console.log('FeaturedImage length:', blog.featuredImage?.length);
    }

} catch (e) {
    console.error(e);
}
