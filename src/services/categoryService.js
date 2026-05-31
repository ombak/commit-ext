// Get all categories
export const getCategories = () => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["categories"], (result) => {
      resolve(result.categories || []);
    });
  });
};

// Save a new category
export const saveCategory = (category) => {
  return new Promise((resolve) => {
    const categories = getCategories();
    const newCategory = {
      id: Date.now().toString(),
      name: category.name,
      color: category.color,
      hex: category.hex,
      createdAt: new Date().toISOString(),
    };
    categories.push(newCategory);
    chrome.storage.local.set({ categories }, () => resolve(newCategory));
  });
};

// Delete a category
export const deleteCategory = (categoryId) => {
  return new Promise((resolve) => {
    const categories = getCategories();
    const updated = categories.filter((c) => c.id !== categoryId);
    chrome.storage.local.set({ categories: updated }, () => resolve());
  });
};

// Assign a category to a comment
export const assignCategory = (commentId, categoryId) => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["commentCategories"], (result) => {
      const commentCategories = result.commentCategories || {};
      commentCategories[commentId] = categoryId;
      chrome.storage.local.set({ commentCategories }, () => resolve());
    });
  });
};

// Remove the category assigned to a comment
export const unassignCategory = (commentId) => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["commentCategories"], (result) => {
      const commentCategories = result.commentCategories || {};
      delete commentCategories[commentId];
      chrome.storage.local.set({ commentCategories }, () => resolve());
    });
  });
};

// Get the category assigned to a comment
export const getCommentCategory = (commentId) => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["commentCategories"], (result) => {
      const commentCategories = result.commentCategories || {};
      resolve(commentCategories[commentId] || null);
    });
  });
};

// Get all comment-category assignments
export const getAllCommentCategories = () => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["commentCategories"], (result) => {
      resolve(result.commentCategories || {});
    });
  });
};
