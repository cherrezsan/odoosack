import {
    click,
    defineMailModels,
    openDiscuss,
    start,
    startServer,
} from "@mail/../tests/mail_test_helpers";
import { describe, test } from "@odoo/hoot";
import { asyncStep, mockService, waitForSteps } from "@web/../tests/web_test_helpers";

describe.current.tags("desktop");
defineMailModels();

test("Channel subscription is renewed when channel is manually added", async () => {
    const pyEnv = await startServer();
    const channelId = pyEnv["discuss.channel"].create({ name: "General", channel_member_ids: [] });
    await start();
    mockService("bus_service", {
        forceUpdateChannels() {
            asyncStep("update-channels");
        },
    });
<<<<<<< 551c2fd6d8ba2520149604c6302f751fea8174eb
    await openDiscuss();
    await click("input[placeholder='Search conversations']");
    await insertText("input[placeholder='Search a conversation']", "General");
    await click("a", { text: "General" });
    await contains(".o-mail-DiscussSidebar-item", { text: "General" });
||||||| 9c9b0c99d6c91ce7c5687fa902b54fe0970dd366
    await openDiscuss();
    await click("input[placeholder='Find or start a conversation']");
    await insertText("input[placeholder='Search a conversation']", "General");
    await click("a", { text: "General" });
    await contains(".o-mail-DiscussSidebar-item", { text: "General" });
=======
    await openDiscuss(channelId);
    await click("[title='Invite People']");
    await click(".o-discuss-ChannelInvitation-selectable", { text: "Mitchell Admin" });
    await click("[title='Invite']:enabled");
>>>>>>> 458c9ab86fc8baedc619529ce6d783908573cd03
    await waitForSteps(["update-channels"]);
});
